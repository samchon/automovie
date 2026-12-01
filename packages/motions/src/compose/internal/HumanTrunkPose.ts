import {
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionClock,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanLean,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrimitive,
  IAutoMovieMotionHumanRoot,
  IAutoMovieMotionHumanTrunk,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readHumanBone } from "../../body/internal/readHumanBone";
import { HumanBalance } from "../../everyday/internal/HumanBalance";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HumanPhysics } from "../../law/internal/HumanPhysics";
import { HumanBoneGroups } from "../../posture/internal/HumanBoneGroups";
import { HumanFoot } from "../../posture/internal/HumanFoot";
import { HumanFrame } from "../../posture/internal/HumanFrame";
import { authoredHumanTrunkPose } from "../../posture/internal/authoredHumanTrunkPose";
import { hipJoints } from "../../posture/internal/hipJoints";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { lowerHumanPosture } from "../../posture/internal/lowerHumanPosture";
import { minimizeHumanBrent } from "../../posture/internal/minimizeHumanBrent";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { AutoMovieMotionHumanJoints } from "./AutoMovieMotionHumanJoints";
import { AutoMovieMotionHumanLeg } from "./AutoMovieMotionHumanLeg";
import { AutoMovieMotionHumanRoot } from "./AutoMovieMotionHumanRoot";
import { humanFootOffset } from "../../posture/internal/humanFootOffset";

/*
 * The trunk's one solver: every pose operation that leans, turns, sinks, bows
 * or counterbalances the body above the legs, behind the public owner
 * `AutoMovieMotionHumanTrunk`.
 *
 * It holds every trunk operation the laws once kept in their own owners: the
 * lumbopelvic rhythm and the hip room, the tilts and pivots about the hips,
 * the crouch, the turn pulse and the counterbalance, the range-share turn
 * with the head righted, and the least hip hinge that brings work within the
 * arms. Its spinal members share a lean or a twist over the spinal joints
 * within their ranges (`distribute`, `bend`, `twist`), which the public
 * owner's `spine` share and turn use.
 *
 * Every operation is a pure function of its inputs: no state is kept between
 * reads, so any second reads alone.
 */
export namespace HumanTrunkPose {
  /* ------------------------------------------------------------------------
   * The lumbopelvic rhythm and the hip room
   * ---------------------------------------------------------------------- */

  /*
   * Shares of a forward trunk inclination taken by the pelvis, the lumbar spine
   * and the thorax: at full forward bending about 40 degrees of lumbar flexion
   * against 70 of hip flexion (Esola et al. 1996, Spine 21:71), so the pelvis
   * takes 0.64 and the spine 0.36, split 0.28 lumbar and 0.08 thoracic.
   */
  export const RHYTHM: Readonly<IRhythm> = {
    pelvis: 0.64,
    lumbar: 0.28,
    thorax: 0.08,
  };

  /*
   * How far short of the hip's flexion range a tilted pelvis stops, degrees
   * (provisional: a margin off the joint's end stop, read from no measured
   * source).
   */
  export const HIP_MARGIN: number = 10;

  /*
   * The hip flexion a forward-tilted pelvis leaves room for, degrees:
   * `HIP_MARGIN` short of the hip's flexion range in `AutoMovieEngineDefaultHumanoidRom`.
   */
  export const HIP_FLEXION: number =
    AutoMovieEngineDefaultHumanoidRom.leftUpperLeg!.flexion!.max - HIP_MARGIN;

  /*
   * A trunk inclined forward by an angle shared by the lumbopelvic rhythm: the
   * pelvis pitch it takes and the spine and chest flexion added to the given
   * joints. A backward inclination is the pelvis alone, since leaning back is a
   * pelvic tilt.
   * Parameter joints: The posture's joints.
   * Parameter inclination: Forward inclination of the trunk, degrees.
   * Parameter pelvisLimit: The most the pelvis may take, degrees (`pelvisLimit`);
   * the spine takes the rest.
   * Returns: The pelvis pitch, degrees, and the joints with the flexion added.
   */
  export function incline(
    joints: IAutoMovieMotionHumanPosture["joints"],
    inclination: number,
    pelvisLimit: number = Infinity,
  ): IAutoMovieMotionHumanTrunk.IInclineResult {
    if (inclination <= 0) return { pitch: inclination, joints };
    const pelvis: number = pelvisPitch(inclination, pelvisLimit);
    const spine: number = inclination - pelvis;
    const out: IAutoMovieMotionHumanPosture["joints"] = { ...joints };
    const share: number = RHYTHM.lumbar / (RHYTHM.lumbar + RHYTHM.thorax);
    addInclination(out, "spine", share, spine);
    addInclination(out, "chest", 1 - share, spine);
    return { pitch: pelvis, joints: out };
  }

  /*
   * A forward trunk inclination whose pelvis keeps its own time: the pelvis
   * takes the rhythm's share of the whole inclination by its own share of the
   * movement, within the room the legs leave it, and the spine takes the rest
   * by the movement's share, plus whatever the pelvis's room turns away. With
   * equal shares it is `incline` of the inclination at that share. A backward
   * inclination is the pelvis alone, by the movement's share.
   * Parameter joints: The posture's joints.
   * Parameter inclination: The trunk's forward inclination at the movement's
   * end, degrees.
   * Parameter pelvisShare: The pelvis's share of its own movement, 0 to 1.
   * Parameter spineShare: The movement's share, 0 to 1, which the spine keeps.
   * Parameter pelvisLimit: The most the pelvis may take now, degrees.
   * Returns: The pelvis pitch, degrees, and the joints with the flexion added.
   */
  export function inclineLed(
    joints: IAutoMovieMotionHumanPosture["joints"],
    inclination: number,
    pelvisShare: number,
    spineShare: number,
    pelvisLimit: number = Infinity,
  ): IAutoMovieMotionHumanTrunk.IInclineResult {
    if (inclination <= 0)
      return incline(joints, inclination * spineShare, pelvisLimit);
    const whole: number = RHYTHM.pelvis * inclination;
    const wanted: number = whole * pelvisShare;
    const pelvis: number = Math.max(0, Math.min(wanted, pelvisLimit));
    const spine: number =
      (inclination - whole) * spineShare + (wanted - pelvis);
    const out: IAutoMovieMotionHumanPosture["joints"] = { ...joints };
    const share: number = RHYTHM.lumbar / (RHYTHM.lumbar + RHYTHM.thorax);
    addInclination(out, "spine", share, spine);
    addInclination(out, "chest", 1 - share, spine);
    return { pitch: pelvis, joints: out };
  }

  /*
   * Add a share of the spine's flexion to one bone, keeping its abduction
   * and twist (incline); a bone the record holds none for starts from zero.
   * Parameter joints: The record, written in place.
   * Parameter bone: The lumbar or thoracic bone.
   * Parameter part: Its share of the spine's flexion, 0 to 1.
   * Parameter spine: The spine's flexion, degrees.
   */
  export function addInclination(
    joints: IAutoMovieMotionHumanPosture["joints"],
    bone: "spine" | "chest",
    part: number,
    spine: number,
  ): void {
    const was: readonly [number, number, number] = joints[bone] ?? ZERO;
    joints[bone] = [was[0] + part * spine, was[1], was[2]];
  }

  /*
   * The pelvis's share of a trunk inclination, in degrees.
   */
  export function pelvisPitch(
    inclination: number,
    pelvisLimit: number = Infinity,
  ): number {
    return inclination <= 0
      ? inclination
      : Math.max(0, Math.min(RHYTHM.pelvis * inclination, pelvisLimit));
  }

  /*
   * The most the pelvis may tilt forward before a planted leg's hip flexion
   * passes `HIP_FLEXION`: each thigh's angle from vertical, with the knee
   * bending forward, from the law of cosines on the hip-to-ankle distance,
   * subtracted from that limit. Squatting and sitting fold the thighs, so the
   * trunk's inclination then comes more from the spine than from the pelvis, as
   * it does when the hips are already flexed.
   * Parameter body: The body.
   * Parameter root: The rig origin with the pelvis level, world metres.
   * Parameter yaw: The heading, degrees.
   * Parameter ankles: The planted ankles, world metres.
   * Returns: Degrees, at least 0.
   */
  export function pelvisLimit(
    body: Pick<IAutoMovieMotionHumanBody, "rest"> & {
      measure: Pick<IAutoMovieMotionHumanBody["measure"], "thigh" | "shank">;
    },
    root: IAutoMovieVector3,
    yaw: number,
    ankles: Record<AutoMovieHumanSide, IAutoMovieVector3>,
  ): number {
    const m: Pick<IAutoMovieMotionHumanBody["measure"], "thigh" | "shank"> =
      body.measure;
    const turn: number = (yaw * Math.PI) / 180;
    const forwardX: number = Math.sin(turn);
    const forwardZ: number = Math.cos(turn);
    let thighs: number = 0;
    for (const side of ["left", "right"] as const) {
      const rest: IAutoMovieVector3 = body.rest.get(`${side}UpperLeg`)!;
      const hipX: number = root.x + rest.x * forwardZ + rest.z * forwardX;
      const hipY: number = root.y + rest.y;
      const hipZ: number = root.z - rest.x * forwardX + rest.z * forwardZ;
      const ankle: IAutoMovieVector3 = ankles[side];
      const d: number = Math.min(
        m.thigh + m.shank,
        Math.hypot(ankle.x - hipX, ankle.y - hipY, ankle.z - hipZ),
      );
      const opening: number = Math.acos(
        Math.max(
          -1,
          Math.min(
            1,
            (m.thigh * m.thigh + d * d - m.shank * m.shank) / (2 * m.thigh * d),
          ),
        ),
      );
      const along: number =
        (ankle.x - hipX) * forwardX + (ankle.z - hipZ) * forwardZ;
      const toward: number = Math.atan2(along, hipY - ankle.y);
      thighs = Math.max(thighs, ((toward + opening) * 180) / Math.PI);
    }
    return Math.max(0, HIP_FLEXION - thighs);
  }

  /*
   * The most the pelvis may take of a forward inclination from a posture, as
   * `sunk` reads it: `pelvisLimit` over the planted legs' ankles at the root
   * the pelvis would have level; unbounded when the posture holds no leg goals.
   * Parameter body: The body.
   * Parameter posture: The posture.
   * Returns: Degrees, at least 0, or `Infinity`.
   */
  export function pelvisRoom(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
  ): number {
    const left: IAutoMovieVector3 | undefined = posture.limbs.leftLeg?.point;
    const right: IAutoMovieVector3 | undefined = posture.limbs.rightLeg?.point;
    if (left === undefined || right === undefined) return Infinity;
    return pelvisLimit(body, level(body, posture), posture.yaw, {
      left,
      right,
    });
  }

  /* ------------------------------------------------------------------------
   * Tilts and pivots of the body above the feet
   * ---------------------------------------------------------------------- */

  /*
   * The body tilted about its root without a balance shift: the small leans a
   * standing body makes inside its base of support (a recoil, a sway, a lean
   * toward a listener).
   * Parameter props: The window and the tilt.
   * Returns: The primitive, on the trunk.
   */
  export function tilt(
    props: IAutoMovieMotionHumanLean.ITilt,
  ): IAutoMovieMotionHumanPrimitive {
    return {
      channels: ["trunk"],
      reads: ["trunk"],
      from: props.from,
      to: props.to,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
      ): IAutoMovieMotionHumanPosture => {
        const more: IAutoMovieMotionHumanLean.IAngles = props.angles(seconds);
        return {
          ...posture,
          pitch: posture.pitch + more.pitch,
          roll: posture.roll + more.roll,
        };
      },
    };
  }

  /*
   * A posture tilted about its hip joint: the pitch and the roll are added and
   * the root is moved so the hips stay where they were. A standing body leans
   * from the hips up while its legs stay on their feet; a tilt about the root,
   * which lies on the floor, would swing the hips away by their height times
   * the tilt's sine and pull the feet off their plants.
   * Parameter body: The body.
   * Parameter posture: The posture.
   * Parameter more: The pitch and the roll added, degrees.
   * Returns: The tilted posture.
   */
  export function pivot(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    more: IAutoMovieMotionHumanLean.IAngles,
  ): IAutoMovieMotionHumanPosture {
    const hips: IAutoMovieVector3 = body.rest.get("hips")!;
    const held: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      posture.root,
      AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading(posture),
        hips,
      ),
    );
    const tilted: IAutoMovieMotionHumanPosture = {
      ...posture,
      pitch: posture.pitch + more.pitch,
      roll: posture.roll + more.roll,
    };
    return {
      ...tilted,
      root: AutoMovieEngineVector3.subtract(
        held,
        AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading(tilted),
          hips,
        ),
      ),
    };
  }

  /*
   * A posture turned rigidly about a world point: the pitch and the roll are
   * added and the root is moved so the point keeps its place in the body's own
   * frame. A body tipped about its ankles (a broken base, a lean against a
   * pull) turns so, its planted legs then solved again at the ankles.
   * Parameter posture: The posture.
   * Parameter point: The point turned about, world metres.
   * Parameter more: The pitch and the roll added, degrees.
   * Returns: The turned posture; the posture's own root and heading when
   * nothing is added.
   */
  export function about(
    posture: IAutoMovieMotionHumanPosture,
    point: IAutoMovieVector3,
    more: IAutoMovieMotionHumanLean.IAngles,
  ): IAutoMovieMotionHumanPosture {
    const own: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(humanPostureHeading(posture)),
      AutoMovieEngineVector3.subtract(point, posture.root),
    );
    const tilted: IAutoMovieMotionHumanPosture = {
      ...posture,
      pitch: posture.pitch + more.pitch,
      roll: posture.roll + more.roll,
    };
    return {
      ...tilted,
      root: AutoMovieEngineVector3.subtract(
        point,
        AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading(tilted),
          own,
        ),
      ),
    };
  }

  /*
   * The body swayed over its feet: tilted about the hips, the hips carried over
   * the floor, and the root lowered until both planted legs reach their feet.
   * This is the lean of a body that keeps its feet where they are (a recoil, a
   * push taken, a weight shift).
   * Parameter props: The window, the tilt, the travel and the legs.
   * Returns: The primitive, on the root and the trunk.
   */
  export function sway(
    props: IAutoMovieMotionHumanLean.ISway,
  ): IAutoMovieMotionHumanPrimitive {
    return {
      channels: ["root", "trunk"],
      reads: ["root", "trunk", "leftLeg", "rightLeg"],
      from: props.from,
      to: props.to,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
        _before?: IAutoMovieMotionHumanPrimitive.Reader,
        resolution?: Parameters<typeof lowerHumanPosture>[3],
      ): IAutoMovieMotionHumanPosture =>
        settle(
          props.body,
          pivot(props.body, posture, props.angles(seconds)),
          props.shift?.(seconds),
          props.legs?.(seconds),
          resolution,
        ),
    };
  }

  /*
   * A posture tipped forward about the hips.
   * Parameter body: The body.
   * Parameter posture: The posture.
   * Parameter pitch: Forward pitch added, degrees.
   * Parameter back: How far the hips move back along the heading, metres.
   * Returns: The tipped posture.
   */
  export function tip(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    pitch: number,
    back: number,
  ): IAutoMovieMotionHumanPosture {
    const hips: IAutoMovieVector3 = body.rest.get("hips")!;
    const frame: IAutoMovieMotionHumanFrame = {
      origin: posture.root,
      yaw: posture.yaw,
    };
    const target: IAutoMovieVector3 = HumanFrame.point(frame, {
      x: hips.x,
      y: hips.y,
      z: hips.z - back,
    });
    const tipped: IAutoMovieMotionHumanPosture = {
      ...posture,
      pitch: posture.pitch + pitch,
    };
    const offset: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      humanPostureHeading(tipped),
      hips,
    );
    return { ...tipped, root: AutoMovieEngineVector3.subtract(target, offset) };
  }

  /*
   * A bow: the trunk pitched by a share of a peak, and with the balance option
   * (`IAutoMovieMotionHumanBalance`, off by default) the hips moved back by the
   * balance shift solved once at the peak (HumanBalance.shift) and
   * scaled between by the pitch's sine, the lever of the trunk's weight ahead
   * of the hips.
   * Parameter props: The body, the standing posture, the peak and the window.
   * Returns: The primitive, on the root and the trunk.
   * When the peak is not positive.
   */
  export function bow(
    props: IAutoMovieMotionHumanLean.IBow,
    window: IAutoMovieMotionHumanBalance.Window = HumanPhysics.prepare(
      props,
      { balance: { by: "hips" } },
      0,
      { duration: props.to, events: [] },
    ),
  ): IAutoMovieMotionHumanPrimitive {
    if (props.peak <= 0) throw new Error("A bow's peak pitch is positive");
    if (window?.by === "trunk")
      HumanPhysics.unsupported(
        window.by,
        "the bow prescribes the trunk pitch and counterbalances with the hips",
      );
    function sine(degrees: number): number {
      return Math.sin((degrees * Math.PI) / 180);
    }
    // Without the balance option the hips stay where they stand: no centre
    // of mass is read. With it, the hips' shift per unit of the pitch's sine
    // is solved once, at the peak, with the plan.
    const lean: number =
      window === null
        ? 0
        : HumanBalance.shift(
            props.body,
            (back: number): IAutoMovieMotionHumanPosture =>
              tip(props.body, props.standing, props.peak, back),
          ) / sine(props.peak);
    return {
      channels: ["root", "trunk"],
      reads: ["root", "trunk"],
      from: props.from,
      to: props.to,
      write: (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
      ): IAutoMovieMotionHumanPosture => {
        const pitch: number =
          props.peak * Math.min(1, Math.max(0, props.weight(seconds)));
        const weight: number = HumanPhysics.weightAt(window, seconds);
        if (weight === 0 || pitch === 0)
          return tip(props.body, posture, pitch, 0);
        return tip(props.body, posture, pitch, lean * sine(pitch) * weight);
      },
    };
  }

  /*
   * A posture with its hips carried over the floor and its root lowered until
   * both planted legs reach their feet: the end of every lean that keeps the
   * feet where they are.
   * Parameter body: The body.
   * Parameter posture: The leaned posture.
   * Parameter shift: The hips' travel in the performer's floor frame, metres
   * (`x` left, `z` forward; `y` is not read); none when absent.
   * Parameter legs: The leg goals the root is lowered against; the posture's own
   * when absent.
   * Parameter resolution: Optional exact FK source borrowed only during this
   * synchronous write.
   * Returns: The posture with the travelled and lowered root; its legs as given.
   */
  export function settle(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    shift?: IAutoMovieVector3,
    legs?: Pick<IAutoMovieMotionHumanPosture["limbs"], "leftLeg" | "rightLeg">,
    resolution?: Parameters<typeof lowerHumanPosture>[3],
  ): IAutoMovieMotionHumanPosture {
    const travel: IAutoMovieVector3 = HumanFrame.point(
      { origin: { x: 0, y: 0, z: 0 }, yaw: posture.yaw },
      { ...(shift ?? { x: 0, y: 0, z: 0 }), y: 0 },
    );
    const moved: IAutoMovieMotionHumanPosture = {
      ...posture,
      root: AutoMovieEngineVector3.add(posture.root, travel),
    };
    const lowered: IAutoMovieMotionHumanPosture = lowerHumanPosture(
      body,
      { ...moved, limbs: { ...moved.limbs, ...legs } },
      undefined,
      resolution,
    );
    return { ...moved, root: lowered.root };
  }

  /* ------------------------------------------------------------------------
   * Shares over the spinal joints within their ranges
   * ---------------------------------------------------------------------- */

  /*
   * An angle shared over joints by weights, each within the room its range
   * leaves on the angle's side: the joints take the angle in proportion to
   * their weights; where one fills its room, it keeps that and the rest is
   * shared again over the others in their weights. At most one pass per joint,
   * so the result is a closed form of its inputs.
   * Parameter angle: The angle shared, degrees, either sign.
   * Parameter weights: Each joint's weight, not negative.
   * Parameter rooms: Each joint's room on the angle's side, degrees, not
   * negative.
   * Returns: Each joint's share, degrees, with the angle's sign; their sum is
   * the angle while it does not exceed the summed rooms of the weighted joints,
   * and that sum beyond.
   */
  export function distribute(
    angle: number,
    weights: readonly number[],
    rooms: readonly number[],
  ): number[] {
    const sign: number = Math.sign(angle);
    const shares: number[] = weights.map((): number => 0);
    const open: boolean[] = weights.map((w: number): boolean => w > 0);
    let rest: number = Math.abs(angle);
    for (let pass: number = 0; pass < weights.length && rest > 0; ++pass) {
      let total: number = 0;
      for (let i: number = 0; i < weights.length; ++i)
        if (open[i]) total += weights[i]!;
      if (total === 0) break;
      // Joints whose proportional share overflows their room take the room
      // and leave the pass; the others are shared again with what remains.
      let filled: boolean = false;
      for (let i: number = 0; i < weights.length; ++i)
        if (open[i] && (rest * weights[i]!) / total >= rooms[i]!) {
          shares[i] = rooms[i]!;
          open[i] = false;
          filled = true;
        }
      if (filled) {
        rest =
          Math.abs(angle) -
          shares.reduce((sum: number, share: number): number => sum + share, 0);
        continue;
      }
      for (let i: number = 0; i < weights.length; ++i)
        if (open[i]) shares[i] = (rest * weights[i]!) / total;
      rest = 0;
    }
    return shares.map((share: number): number => sign * share);
  }

  /*
   * The room a joint's range leaves an axis from its present angle toward one
   * side, degrees, not negative: unbounded where the rig gives the axis no
   * range, none where the axis is locked.
   * Parameter body: The body, for the joint's range.
   * Parameter bone: The joint.
   * Parameter axis: The clinical axis: 0 flexion, 1 abduction, 2 twist.
   * Parameter present: The joint's present angle on the axis, degrees.
   * Parameter sign: The side, +1 toward the range's maximum or -1 toward its
   * minimum.
   * Returns: Degrees.
   */
  export function room(
    body: IAutoMovieMotionHumanBody,
    bone: AutoMovieHumanoidBone,
    axis: 0 | 1 | 2,
    present: number,
    sign: number,
  ): number {
    const limits: ReturnType<typeof AutoMovieEngineKinematics.getConstraint> =
      AutoMovieEngineKinematics.getConstraint(
        bone,
        readHumanBone(body, bone)?.constraint ?? null,
      );
    const range: Limits | undefined =
      axis === 0
        ? limits?.flexion
        : axis === 1
          ? limits?.abduction
          : limits?.twist;
    if (range === null || range === undefined) return Infinity;
    return Math.max(0, sign > 0 ? range.max - present : present - range.min);
  }

  /*
   * A lean shared over the spinal joints: a forward flexion and a side bend,
   * each shared over the lumbar (`spine`), thoracic (`chest`) and cervical
   * (`neck`) joints by the given weights within each joint's room, the pelvis
   * and every other joint unchanged.
   * Parameter body: The body, for the joints' ranges.
   * Parameter posture: The posture.
   * Parameter flexion: Forward flexion, degrees; negative extends.
   * Parameter side: Side bend, degrees, positive toward the performer's left.
   * Parameter weights: The lumbar, thoracic and cervical weights.
   * Returns: The posture with the spinal joints bent.
   */
  export function bend(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    flexion: number,
    side: number,
    weights: Readonly<ISpinal>,
  ): IAutoMovieMotionHumanPosture {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    // The side bend is about each joint's +Z, negative to the performer's
    // left (`AutoMovieEngineHumanoidJointAxes`), so a bend to the left is a
    // negative abduction.
    for (const [axis, angle] of [
      [0, flexion],
      [1, -side],
    ] as const) {
      if (angle === 0) continue;
      const shares: number[] = distribute(
        angle,
        SPINAL.map((bone: SpinalBone): number => weights[SEGMENT[bone]]),
        SPINAL.map((bone: SpinalBone): number =>
          room(
            body,
            bone,
            axis,
            (joints[bone] ?? ZERO)[axis],
            Math.sign(angle),
          ),
        ),
      );
      SPINAL.forEach((bone: SpinalBone, i: number): void => {
        const was: readonly [number, number, number] = joints[bone] ?? ZERO;
        const next: [number, number, number] = [was[0], was[1], was[2]];
        next[axis] += shares[i]!;
        joints[bone] = next;
      });
    }
    return { ...posture, joints };
  }

  /*
   * The most a lean may bend the spinal joints on one axis from a posture:
   * the summed room of the weighted joints, degrees.
   * Parameter body: The body.
   * Parameter posture: The posture.
   * Parameter axis: 0 for flexion, 1 for the side bend.
   * Parameter sign: The side: +1 forward or to the left, -1 back or to the
   * right.
   * Parameter weights: The lumbar, thoracic and cervical weights.
   * Returns: Degrees.
   */
  export function bendRoom(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    axis: 0 | 1,
    sign: number,
    weights: Readonly<ISpinal>,
  ): number {
    // The side bend to the left is a negative abduction.
    const toward: number = axis === 1 ? -sign : sign;
    return SPINAL.reduce(
      (sum: number, bone: SpinalBone): number =>
        weights[SEGMENT[bone]] > 0
          ? sum +
            room(body, bone, axis, (posture.joints[bone] ?? ZERO)[axis], toward)
          : sum,
      0,
    );
  }

  /*
   * A twist about the vertical shared over the lumbar (`spine`) and thoracic
   * (`chest`) joints by the given weights within each joint's room, and with
   * `righting` taken back by the neck and the head within theirs, half each,
   * so the head keeps facing as it did.
   * Parameter body: The body, for the joints' ranges.
   * Parameter posture: The posture.
   * Parameter yaw: The twist, degrees, positive toward the performer's left.
   * Parameter weights: The lumbar and thoracic weights; the cervical weight is
   * not read.
   * Parameter righting: Whether the neck and the head take the twist back.
   * Returns: The posture with the spinal joints twisted.
   */
  export function twist(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    yaw: number,
    weights: Readonly<ISpinal>,
    righting: boolean,
  ): IAutoMovieMotionHumanPosture {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    const bones: readonly SpinalBone[] = ["spine", "chest"];
    const shares: number[] = distribute(
      yaw,
      bones.map((bone: SpinalBone): number => weights[SEGMENT[bone]]),
      bones.map((bone: SpinalBone): number =>
        room(body, bone, 2, (joints[bone] ?? ZERO)[2], Math.sign(yaw)),
      ),
    );
    let turned: number = 0;
    bones.forEach((bone: SpinalBone, i: number): void => {
      const was: readonly [number, number, number] = joints[bone] ?? ZERO;
      joints[bone] = [was[0], was[1], was[2] + shares[i]!];
      turned += shares[i]!;
    });
    if (righting)
      for (const bone of ["neck", "head"] as const) {
        const was: readonly [number, number, number] = joints[bone] ?? ZERO;
        const back: number = -turned / 2;
        joints[bone] = [
          was[0],
          was[1],
          was[2] +
            Math.sign(back) *
              Math.min(
                Math.abs(back),
                room(body, bone, 2, was[2], Math.sign(back)),
              ),
        ];
      }
    return { ...posture, joints };
  }

  /*
   * The most a twist may turn the lumbar and thoracic joints from a posture
   * toward one side: their summed room, degrees.
   * Parameter body: The body.
   * Parameter posture: The posture.
   * Parameter sign: +1 toward the performer's left, -1 toward the right.
   * Parameter weights: The lumbar and thoracic weights.
   * Returns: Degrees.
   */
  export function twistRoom(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    sign: number,
    weights: Readonly<ISpinal>,
  ): number {
    return (["spine", "chest"] as const).reduce(
      (sum: number, bone: SpinalBone): number =>
        weights[SEGMENT[bone]] > 0
          ? sum + room(body, bone, 2, (posture.joints[bone] ?? ZERO)[2], sign)
          : sum,
      0,
    );
  }

  /* ------------------------------------------------------------------------
   * Turns, crouches and counterbalances
   * ---------------------------------------------------------------------- */

  /*
   * The chest's share of a trunk turn; the lumbar spine takes the rest.
   */
  export const CHEST: number = 0.6;

  /*
   * A turn: the trunk twists on the pelvis and comes back (the wind-up and the
   * rotation of a throw or a punch, a turn toward a neighbour).
   * Parameter clock: The action's clock.
   * Parameter rise: The instants the turn starts growing and is full at.
   * Parameter fall: The instants the turn starts shrinking and is gone at.
   * Parameter degrees: The twist at its fullest, degrees; positive toward the
   * performer's left.
   * Returns: The primitive, on the trunk.
   */
  export function turn(
    clock: IAutoMovieMotionClock,
    rise: readonly [string, string],
    fall: readonly [string, string],
    degrees: number,
  ): IAutoMovieMotionHumanPrimitive {
    return AutoMovieMotionHumanJoints.pulse(clock, rise, fall, {
      chest: [0, 0, CHEST * degrees],
      spine: [0, 0, (1 - CHEST) * degrees],
    });
  }

  /*
   * A trunk turned toward one side by a share of its own range, with the head
   * righted against it: the spine and the chest each bend to that side and
   * twist toward it by the same share of their own range toward that side, and
   * the neck and the head take back what those two turned, half each, within
   * their own ranges, so the head stays upright and facing as it was (the
   * head-righting reflex keeps the head vertical as the trunk tilts).
   *
   * The spine's side bend is about its +Z, negative to the performer's left,
   * and its twist about +Y turns the chest to the left
   * (`AutoMovieEngineHumanoidJointAxes`); the neck and the head share those
   * axes. A share is the fraction of the way from each joint's present angle to
   * the end of its range toward the side; a negative share turns the trunk the
   * other way by that fraction of the way to the other ends. A joint the rig
   * leaves without a freedom keeps it.
   * Parameter body: The body, for its joints' ranges.
   * Parameter posture: The posture.
   * Parameter share: The share of the way to the range's ends, from -1 to 1;
   * positive toward `side`.
   * Parameter side: The side the trunk turns toward at a positive share.
   * Returns: The posture with the spine, the chest, the neck and the head set;
   * every other part unchanged.
   */
  export function turned(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    share: number,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanPosture {
    const toLeft: number = side === "left" ? 1 : -1;
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    let roll: number = 0;
    let twisted: number = 0;
    for (const bone of ["spine", "chest"] as const) {
      const was: readonly [number, number, number] = joints[bone] ?? ZERO;
      const limits: ReturnType<typeof AutoMovieEngineKinematics.getConstraint> =
        constraint(body, bone);
      const next: [number, number, number] = [
        was[0],
        toward(was[1], limits?.abduction, -toLeft, share),
        toward(was[2], limits?.twist, toLeft, share),
      ];
      roll += next[1] - was[1];
      twisted += next[2] - was[2];
      joints[bone] = next;
    }
    for (const bone of ["neck", "head"] as const) {
      const was: readonly [number, number, number] = joints[bone] ?? ZERO;
      const limits: ReturnType<typeof AutoMovieEngineKinematics.getConstraint> =
        constraint(body, bone);
      joints[bone] = [
        was[0],
        within(was[1] - roll / 2, was[1], limits?.abduction),
        within(was[2] - twisted / 2, was[2], limits?.twist),
      ];
    }
    return { ...posture, joints };
  }

  /*
   * Where a posture puts each foot: its ankle and its rotation as the posture
   * resolves, whether its legs are goals or joint angles alone.
   * Parameter body: The body.
   * Parameter posture: The posture.
   * Returns: Each foot's placement, world frame.
   */
  export function footing(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
  ): Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> {
    const resolution: ReturnType<typeof prepareHumanPoseResolution> =
      prepareHumanPoseResolution();
    const bones: ReturnType<typeof poseBones> = poseBones(
      body,
      resolveHumanPosture.seeded(body, posture, undefined, {}, resolution).pose,
      resolution(),
      HumanBoneGroups.FEET,
    );
    function at(
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanFoot.IPlacement {
      return {
        ankle: bones.get(`${side}Foot`)!.worldPosition,
        rotation: bones.get(`${side}Foot`)!.worldRotation,
      };
    }
    return { left: at("left"), right: at("right") };
  }

  /*
   * A posture with legs planted on given feet: each named leg a planted goal on
   * its foot's placement, its knee hinted over the foot from the posture's
   * root, so lowering the root bends the knee instead of carrying the foot down
   * with it.
   * Parameter body: The body.
   * Parameter posture: The posture whose root carries the knees' rest places.
   * Parameter feet: Each foot's placement, world frame.
   * Parameter legs: The legs planted.
   * Returns: The posture with those legs' goals.
   */
  export function planted(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    feet: Readonly<
      Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
    >,
    legs: readonly AutoMovieHumanSide[],
  ): IAutoMovieMotionHumanPosture {
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
    for (const side of legs)
      limbs[`${side}Leg`] = AutoMovieMotionHumanLeg.goal(
        body,
        posture,
        side,
        feet[side],
        true,
      );
    return { ...posture, limbs };
  }

  /*
   * Prepare fixed foot placements for repeated actual planted postures.
   * Parameter body: The unchanged body supplying rest knee/toe geometry.
   * Parameter feet: The unchanged ankle/rotation placements, borrowed for this
   * reader.
   * Parameter legs: The unchanged ordered legs to plant, both by default; duplicate
   * visits remain duplicate goal writes.
   * Returns: A fresh posture/limb map at each current root/yaw, with original
   * borrowed foot fields and fresh knee/contact values.
   */
  export function preparePlanted(
    body: IAutoMovieMotionHumanBody,
    feet: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
    legs: readonly AutoMovieHumanSide[] = ["left", "right"],
  ): (posture: IAutoMovieMotionHumanPosture) => IAutoMovieMotionHumanPosture {
    const goals: Partial<
      Record<
        AutoMovieHumanSide,
        ReturnType<typeof AutoMovieMotionHumanLeg.prepareGoal>
      >
    > = {};
    for (const side of legs)
      if (goals[side] === undefined)
        goals[side] = AutoMovieMotionHumanLeg.prepareGoal(
          body,
          side,
          feet[side],
          true,
        );
    return (
      posture: IAutoMovieMotionHumanPosture,
    ): IAutoMovieMotionHumanPosture => {
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
      for (const side of legs) limbs[`${side}Leg`] = goals[side]!(posture);
      return { ...posture, limbs };
    };
  }

  /*
   * A posture sunk into its knees: the hips lowered and moved back along the
   * heading, and the trunk inclined forward over them by the lumbopelvic rhythm
   * (`incline`), the pelvis taking no more than the planted legs' hip flexion
   * leaves it (`pelvisLimit`) and the spine the rest. The legs keep their
   * goals. The hips start where the posture's own heading (its yaw, pitch and
   * roll) puts them, so a posture already pitched (a lean an earlier action
   * left) at no depth, back or inclination is returned in place.
   * Parameter body: The body.
   * Parameter posture: The posture, its pelvis level or already pitched.
   * Parameter depth: How far the hips sink, metres.
   * Parameter inclination: The trunk's forward inclination, degrees.
   * Parameter back: How far the hips move back along the heading, metres.
   * Returns: The sunk posture.
   */
  export function sunk(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    depth: number,
    inclination: number,
    back: number,
  ): IAutoMovieMotionHumanPosture {
    const hips: IAutoMovieVector3 = body.rest.get("hips")!;
    // The hips where the posture's own heading puts them, then lowered and
    // moved back along the yaw.
    const goal: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        posture.root,
        AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading(posture),
          hips,
        ),
      ),
      HumanFrame.point(
        { origin: { x: 0, y: 0, z: 0 }, yaw: posture.yaw },
        { x: 0, y: -depth, z: -back },
      ),
    );
    const levelled: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      goal,
      HumanFrame.point(
        { origin: { x: 0, y: 0, z: 0 }, yaw: posture.yaw },
        hips,
      ),
    );
    const left: IAutoMovieHumanLimbGoal | undefined = posture.limbs.leftLeg;
    const right: IAutoMovieHumanLimbGoal | undefined = posture.limbs.rightLeg;
    const tilted: IAutoMovieMotionHumanTrunk.IInclineResult = incline(
      posture.joints,
      inclination,
      left === undefined || right === undefined
        ? Infinity
        : pelvisLimit(body, levelled, posture.yaw, {
            left: left.point,
            right: right.point,
          }),
    );
    const tipped: IAutoMovieMotionHumanPosture = {
      ...posture,
      pitch: posture.pitch + tilted.pitch,
      joints: tilted.joints,
    };
    return {
      ...tipped,
      root: AutoMovieEngineVector3.subtract(
        goal,
        AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading(tipped),
          hips,
        ),
      ),
    };
  }

  /*
   * A crouch over two windows of a clock.
   */
  export interface ICrouch extends IShape {
    /*
     * The action's clock.
     */
    clock: IAutoMovieMotionClock;

    /*
     * The instants the body starts sinking and is lowest at.
     */
    rise: readonly [string, string];

    /*
     * The instants the body starts rising and stands again at.
     */
    fall: readonly [string, string];
  }

  /*
   * Fixed stance, planted limbs and geometric demand shared by repetitions of
   * one crouch.
   */
  export interface IShape {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * Optional centre-of-mass correction around the given hip displacement.
     */
    balance?: IAutoMovieMotionHumanBalance;

    /*
     * A standing posture of the action, the one the balance is solved on.
     */
    standing: IAutoMovieMotionHumanPosture;

    /*
     * How far the hips sink at the lowest, metres; not negative.
     */
    depth: number;

    /*
     * Backward hip travel at the lowest, metres. Negative moves forward.
     */
    back?: number;

    /*
     * The trunk's forward inclination at the lowest, degrees, shared between
     * the pelvis and the spine by `sunk`; not negative.
     */
    pitch: number;

    /*
     * The legs the crouch plants where `standing` puts their feet; both when
     * absent. A leg left out is the caller's to place.
     */
    legs?: readonly AutoMovieHumanSide[];
  }

  /*
   * A crouch: the hips sink and the trunk inclines forward over them (`sunk`),
   * the hips moved so the centre of mass stays over the feet where they bear,
   * back over flat feet and forward over a forefoot whose heel the ankle's
   * range lifts, and the body stands again (a duck, the dip before a jump, a
   * load taken into the legs). The crouch plants its legs itself on the feet
   * the standing posture shows (`footing`, `planted`), so the knees bend under
   * the sinking hips whatever the action before it left: a stance with leg
   * goals, or an exercise whose legs are joint angles alone, under which a root
   * lowered without goals would carry straight legs through the floor.
   * Parameter props: The body, the standing posture, the windows, the depth, the
   * pitch and the legs planted.
   * Returns: The primitive, on the root, the trunk and the planted legs.
   * When the depth or the pitch is negative.
   */
  export function crouch(
    props: ICrouch,
    window: IAutoMovieMotionHumanBalance.Window = HumanPhysics.fromClock(
      props,
      { balance: { by: "hips" } },
      0,
      props.clock,
    ),
  ): IAutoMovieMotionHumanPrimitive {
    if (window?.by === "trunk")
      HumanPhysics.unsupported(
        window.by,
        "the crouch prescribes the trunk pitch and moves the hips under it",
      );
    const lower: ReturnType<typeof prepareCrouch> = prepareCrouch(
      props,
      window,
    );
    const legs: readonly AutoMovieHumanSide[] = props.legs ?? ["left", "right"];
    return {
      channels: [
        "root",
        "trunk",
        ...legs.map((side: AutoMovieHumanSide): LegChannel => `${side}Leg`),
      ],
      from: props.clock.at(props.rise[0]),
      to: props.clock.at(props.fall[1]),
      write: (
        posture: IAutoMovieMotionHumanPosture,
        seconds: number,
      ): IAutoMovieMotionHumanPosture =>
        lower(
          posture,
          props.clock.envelope(props.rise, props.fall, seconds),
          HumanPhysics.weightAt(window, seconds),
        ),
    };
  }

  /*
   * Prepare one crouch's planted feet and full-depth balance shift so repeated
   * clock windows can apply the same geometry with their own share. The body,
   * standing posture and dimensional inputs remain unchanged for the returned
   * reader's lifetime; a different stance or depth prepares anew.
   * Parameter props: The body, fixed stance, hip displacement, inclination and
   * planted legs.
   * Returns: A posture writer at the supplied share in [0, 1], without a clock
   * or sampled pose cache.
   * When depth or pitch is negative or non-numeric.
   */
  export function prepareCrouch(
    props: IShape,
    window?: IAutoMovieMotionHumanBalance.Window,
  ): (
    posture: IAutoMovieMotionHumanPosture,
    share: number,
    weight?: number,
  ) => IAutoMovieMotionHumanPosture {
    if (window === undefined)
      HumanPhysics.fixed(
        props,
        "a geometric crouch share has no event clock for a timed balance correction",
      );
    if (props.depth < 0 || props.pitch < 0)
      throw new Error("A crouch's depth and pitch are not negative");
    const displacement: number = props.back ?? 0;
    const legs: readonly AutoMovieHumanSide[] = props.legs ?? ["left", "right"];
    const feet: Record<
      AutoMovieHumanSide,
      IAutoMovieMotionHumanFoot.IPlacement
    > = footing(props.body, props.standing);
    const planting: ReturnType<typeof preparePlanted> = preparePlanted(
      props.body,
      feet,
      legs,
    );

    // The legs are planted before the hips sink, so `sunk` reads the thighs
    // the pelvis's share is limited by, and the knees bend as the root goes
    // down.
    function low(
      posture: IAutoMovieMotionHumanPosture,
      share: number,
      back: number,
    ): IAutoMovieMotionHumanPosture {
      return planting(
        sunk(
          props.body,
          planting(posture),
          props.depth * share,
          props.pitch * share,
          back + displacement * share,
        ),
      );
    }
    // Optional balance adds one prepared correction to the geometric path.
    const back: number =
      window === undefined || window === null
        ? 0
        : HumanBalance.shift(
            props.body,
            (b: number): IAutoMovieMotionHumanPosture =>
              low(props.standing, 1, b),
          );
    return (
      posture: IAutoMovieMotionHumanPosture,
      share: number,
      weight: number = 0,
    ): IAutoMovieMotionHumanPosture =>
      low(posture, share, back * share * weight);
  }

  /*
   * The ankle's dorsiflexion in a crouch, degrees: the most measured while
   * crouching, 28 +- 10 at a knee flexion of 149 +- 6 (Hyodo, Masuda, Aizawa,
   * Jinno and Morita 2017, Braz J Phys Ther 21:159), the bend law's
   * `bendLower.ANKLE`.
   */
  export const CROUCH_ANKLE: number = 28;

  /*
   * The heel lift of a heels-up crouch at its lowest pose, degrees about the
   * toes' joint: the bend law's squat lift (`bendLower.HEEL.squat`,
   * provisional, no source found).
   */
  export const CROUCH_HEEL: number = 30;

  /*
   * When in a crouch's descent the ankle reaches its most dorsiflexion, as a
   * share of the descent's time: the midpoint of the male and female medians,
   * 86.75 and 90.17 percent, of a bodyweight squat whose knee, hip and lumbar
   * spine peak at 97.6 to 99.2 percent (Zawadka, Smolka, Skublewska-Paszkowska,
   * Lukasik and Gawda 2020, J Sports Sci Med 19:500, Table 2). The ankle holds
   * its dorsiflexion from there to the lowest pose.
   */
  export const CROUCH_ANKLE_PEAK: number = 0.88;

  /*
   * When in a crouch's descent the pelvis reaches its most anterior tilt, as a
   * share of the descent's time: the midpoint of the male and female medians,
   * 62.33 and 70.25 percent, in the same squats (Zawadka et al. 2020, Table
   * 2), after which the tilt "stays constant or decreases"; it is held here.
   */
  export const CROUCH_PELVIS_PEAK: number = 0.66;

  /*
   * A knee crouch's leg angles at its lowest pose: the shank tilts forward by
   * the crouching ankle's dorsiflexion (no more than the ankle's range) plus
   * the heel lift, and the thigh by the rest of the knee flexion, refused where
   * that leaves the hip's flexion range no room before the trunk inclines.
   * Parameter knee: The knee flexion, degrees.
   * Parameter heel: The heel lift, degrees; none with the heels flat.
   * Parameter ankle: The crouching ankle's dorsiflexion, degrees (the
   * `crouch.ankle` default).
   * Parameter field: The refused field's axis.
   * Returns: The ankle's dorsiflexion, the shank's and the thigh's tilts and
   * the hip's flexion range, degrees.
   * `parameter` on `field` where the thigh's tilt reaches the hip's flexion
   * range, with the deepest knee flexion these heels allow.
   */
  export function kneeAngles(
    knee: number,
    heel: number,
    ankle: number,
    field: string,
  ): IKneeAngles {
    const dorsiflexion: number = Math.min(ankle, flexionLimit("leftFoot"));
    const hipRange: number = flexionLimit("leftUpperLeg");
    const shankTilt: number = dorsiflexion + heel;
    const thighTilt: number = knee - shankTilt;
    if (thighTilt >= hipRange)
      throw new AutoMovieMotionHumanRefusal({
        kind: "parameter",
        axis: field,
        value: knee,
        feasible: {
          kind: "range",
          minimum: 0,
          maximum: hipRange + shankTilt,
          unit: "degrees",
          open: "maximum",
        },
        reason: `a knee flexion of ${knee} degrees needs ${thighTilt.toFixed(0)} degrees of hip flexion before the trunk inclines, past the ${hipRange} degree range; with ${heel === 0 ? "flat heels" : "these heels"} the knee flexion must stay under ${(hipRange + shankTilt).toFixed(0)} degrees`,
        fix: `crouch less deep${heel === 0 ? ", or raise the heels" : ""}`,
      });
    return { dorsiflexion, shankTilt, thighTilt, hipRange };
  }

  /*
   * The farthest a knee crouch's trunk inclines when the folded thighs leave
   * the pelvis no room: the lumbar joint's flexion range, scaled up by the
   * thoracic share the rhythm adds to it, degrees.
   */
  export function kneeInclineReach(): number {
    return (
      (flexionLimit("spine") * (RHYTHM.lumbar + RHYTHM.thorax)) / RHYTHM.lumbar
    );
  }

  /*
   * A knee crouch's legs at the shares of its movement: the shank's tilt by
   * the ankle's share and the knee's flexion by the knee's, the thigh taking
   * the knee's flexion less the shank's tilt, the heel risen about the toes'
   * joint by what the ankle's range leaves, the feet pivoted there, the hip
   * joints over each ankle from the leg's two lengths, and the trunk inclined
   * on the moved root with the pelvis on its own share (`inclineLed`) and
   * tipped.
   * Parameter scope: What the legs are read from.
   * Returns: The posture at the shares for each inclination at the lowest pose.
   */
  export function kneeLegs(scope: IKneeScope): KneeAtShare {
    const {
      body,
      yaw,
      heel,
      dorsiflexion,
      shankTilt,
      thighTilt,
      standing,
    }: IKneeScope = scope;
    const m: IAutoMovieMotionHumanBody["measure"] = body.measure;
    // The shank tilts by the ankle's share, so the ankle never passes the
    // crouching ankle: it takes the shank's tilt until it reaches it, and the
    // heel rises about the toes' joint by the rest.
    function lift(ankle: number): number {
      return Math.max(0, shankTilt * ankle - dorsiflexion);
    }
    const heading: IAutoMovieQuaternion = HumanFrame.turn(yaw);
    const sockets: Record<AutoMovieHumanSide, IAutoMovieVector3> | undefined =
      heel === 0
        ? undefined
        : {
            left: humanFootOffset(body, "left", "mtp"),
            right: humanFootOffset(body, "right", "mtp"),
          };

    // A leg held by joint angles alone has no goal to read its foot from: its
    // foot is planted where the posture at the window's opening puts it, read
    // once, and only when a leg needs it.
    let opening:
      | Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>
      | undefined;
    // The feet at the ankle's share: each pivots about its toes' joint by the
    // heel's lift there.
    function placements(
      posture: IAutoMovieMotionHumanPosture,
      ankle: number,
    ): Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement> {
      function foot(
        side: AutoMovieHumanSide,
      ): IAutoMovieMotionHumanFoot.IPlacement {
        const goal: IAutoMovieHumanLimbGoal | undefined =
          posture.limbs[`${side}Leg`];
        const flat: IAutoMovieMotionHumanFoot.IPlacement =
          goal === undefined
            ? (opening ??= footing(body, standing))[side]
            : { ankle: goal.point, rotation: goal.rotation ?? heading };
        const socket: IAutoMovieVector3 | undefined = sockets?.[side];
        return socket === undefined
          ? flat
          : HumanFoot.pivot(
              body,
              side,
              { type: "offset", offset: socket },
              AutoMovieEngineVector3.add(
                flat.ankle,
                AutoMovieEngineQuaternion.rotateVector(flat.rotation, socket),
              ),
              HumanFoot.heading(flat.rotation),
              -lift(ankle),
            );
      }
      return { left: foot("left"), right: foot("right") };
    }
    function feet(
      posture: IAutoMovieMotionHumanPosture,
      placed: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
    ): IAutoMovieMotionHumanPosture["limbs"] {
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = {
        ...posture.limbs,
      };
      for (const side of ["left", "right"] as const)
        limbs[`${side}Leg`] = AutoMovieMotionHumanLeg.goal(
          body,
          posture,
          side,
          placed[side],
          true,
        );
      return limbs;
    }

    // The hip joints over each ankle at the shares, from the leg's two
    // lengths at their tilts, averaged over the two legs: the shank's by the
    // ankle's share, the thigh's the knee's flexion by the knee's share less
    // the shank's. The standing legs stand a little off the straight vertical
    // leg this places at the start; that difference is carried in by the
    // knee's share, so the root starts where the standing posture puts it and
    // ends where the leg's geometry does.
    const forward: IAutoMovieVector3 = HumanFrame.point(
      { origin: { x: 0, y: 0, z: 0 }, yaw },
      { x: 0, y: 0, z: 1 },
    );
    function rad(deg: number): number {
      return (deg * Math.PI) / 180;
    }
    const joints: ReturnType<typeof hipJoints> = hipJoints(
      body,
      standing.root,
      heading,
    );
    function over(
      shares: IKneeShares,
      placed: Record<
        AutoMovieHumanSide,
        IAutoMovieMotionHumanFoot.IPlacement
      > = placements(standing, shares.ankle),
    ): IAutoMovieVector3 {
      const shank: number = rad(shankTilt * shares.ankle);
      const thigh: number = rad(
        Math.max(
          0,
          (shankTilt + thighTilt) * shares.knee - shankTilt * shares.ankle,
        ),
      );
      const vertical: IAutoMovieVector3 = {
        x: 0,
        y: m.shank * Math.cos(shank) + m.thigh * Math.cos(thigh),
        z: 0,
      };
      const horizontal: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        forward,
        m.shank * Math.sin(shank) - m.thigh * Math.sin(thigh),
      );
      let out: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
      for (const side of ["left", "right"] as const) {
        const hip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.add(placed[side].ankle, vertical),
          horizontal,
        );
        out = AutoMovieEngineVector3.add(
          out,
          AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.subtract(hip, joints[side]),
            0.5,
          ),
        );
      }
      return out;
    }
    const start: IAutoMovieVector3 = over({ knee: 0, ankle: 0, pelvis: 0 });
    function move(
      shares: IKneeShares,
      placed?: Record<AutoMovieHumanSide, IAutoMovieMotionHumanFoot.IPlacement>,
    ): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.subtract(over(shares, placed), start),
        AutoMovieEngineVector3.scale(start, shares.knee),
      );
    }

    // Bind fixed raw geometry for one set of shares; every inclination still
    // tips the trunk and writes actual current-root knee goals.
    return (
      posture: IAutoMovieMotionHumanPosture,
      shares: IKneeShares,
    ): ((
      inclination: number,
      resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
    ) => IAutoMovieMotionHumanPosture) => {
      // Moving and tipping the root leave these raw leg goals unchanged.
      // Share only their current placements, rebuilding the actual knees
      // below.
      const placed: Record<
        AutoMovieHumanSide,
        IAutoMovieMotionHumanFoot.IPlacement
      > = placements(posture, shares.ankle);
      const moved: IAutoMovieMotionHumanPosture = {
        ...posture,
        root: AutoMovieEngineVector3.add(
          posture.root,
          move(shares, posture === standing ? placed : undefined),
        ),
      };
      const limit: number = pelvisLimit(body, moved.root, yaw, {
        left: placed.left.ankle,
        right: placed.right.ankle,
      });
      return (
        inclination: number,
        resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
      ): IAutoMovieMotionHumanPosture => {
        const inclined: IAutoMovieMotionHumanTrunk.IInclineResult = inclineLed(
          moved.joints,
          inclination,
          shares.pelvis,
          shares.knee,
          limit,
        );
        const tipped: IAutoMovieMotionHumanPosture = tip(
          body,
          { ...moved, joints: inclined.joints },
          inclined.pitch,
          0,
        );
        const toes: readonly [number, number, number] = [
          heel === 0 ? 0 : lift(shares.ankle),
          0,
          0,
        ];
        return lowerHumanPosture(
          body,
          {
            ...tipped,
            joints:
              heel === 0
                ? tipped.joints
                : { ...tipped.joints, leftToes: toes, rightToes: [...toes] },
            limbs: feet(tipped, placed),
          },
          undefined,
          resolution,
        );
      };
    };
  }

  /*
   * A knee crouch's leg angles at its lowest pose, degrees (`kneeAngles`).
   */
  export interface IKneeAngles {
    /*
     * The ankle's dorsiflexion.
     */
    dorsiflexion: number;

    /*
     * The shank's forward tilt.
     */
    shankTilt: number;

    /*
     * The thigh's forward tilt.
     */
    thighTilt: number;

    /*
     * The hip's flexion range.
     */
    hipRange: number;
  }

  /*
   * What a knee crouch reads its legs from (`kneeLegs`).
   */
  export interface IKneeScope {
    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The standing heading, degrees.
     */
    yaw: number;

    /*
     * The heel lift about the toes' joint, degrees; zero for flat heels.
     */
    heel: number;

    /*
     * The crouching ankle's dorsiflexion, degrees.
     */
    dorsiflexion: number;

    /*
     * The shank's tilt at the lowest pose, degrees.
     */
    shankTilt: number;

    /*
     * The thigh's tilt at the lowest pose, degrees.
     */
    thighTilt: number;

    /*
     * The standing posture.
     */
    standing: IAutoMovieMotionHumanPosture;
  }

  /*
   * How far a knee crouch's joints are through their movement, each 0 to 1
   * (`kneeLegs`): the knee's flexion, which the hips' drop and the spine
   * follow; the ankle's dorsiflexion, which tilts the shank and lifts the
   * heel; and the pelvis's tilt.
   */
  export interface IKneeShares {
    /*
     * The knee's share, which the thigh, the hips and the spine follow.
     */
    knee: number;

    /*
     * The ankle's share, which tilts the shank and lifts the heel.
     */
    ankle: number;

    /*
     * The pelvis's share of its tilt.
     */
    pelvis: number;
  }

  /*
   * A knee crouch's raw geometry bound for one set of shares, read at the
   * trunk's inclination at the lowest pose (`kneeLegs`).
   */
  export type KneeAtShare = (
    posture: IAutoMovieMotionHumanPosture,
    shares: IKneeShares,
  ) => (
    inclination: number,
    resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
  ) => IAutoMovieMotionHumanPosture;

  /*
   * A counterbalance: the hips move back along the heading under a limb held
   * out ahead and come forward again as it returns (a kick's leg, a load at
   * arm's length), by the shift that puts the centre of mass of the extended
   * pose back over the feet.
   * Parameter body: The body.
   * Parameter clock: The action's clock.
   * Parameter rise: The instants the limb starts extending and is fullest at.
   * Parameter fall: The instants the limb starts returning and is back at.
   * Parameter extended: The action's posture at the limb's fullest extension.
   * Parameter balance: The balancing shift asked (`IAutoMovieMotionHumanBalance`);
   * absent, the hips are not shifted and no centre of mass is read.
   * Returns: The primitive, on the root.
   * `base` on `balance` when no place of the hips within
   * `HumanBalance.REACH` brings the centre of mass inside the feet.
   */
  export function counterbalance(
    body: IAutoMovieMotionHumanBody,
    clock: IAutoMovieMotionClock,
    rise: readonly [string, string],
    fall: readonly [string, string],
    extended: IAutoMovieMotionHumanPosture,
    balance?: IAutoMovieMotionHumanBalance,
  ): IAutoMovieMotionHumanPrimitive {
    // Without the balance option the hips stay where the action puts them:
    // no centre of mass is read and nothing is shifted.
    const window: IAutoMovieMotionHumanBalance.Window = HumanPhysics.fromClock(
      { balance },
      { balance: { by: "hips" } },
      0,
      clock,
    );
    if (window?.by === "trunk")
      HumanPhysics.unsupported(
        window.by,
        "the counterbalance primitive moves the root under the extended limb",
      );
    if (window === null)
      return AutoMovieMotionHumanRoot.excursion(clock, rise, fall, {
        point: { x: 0, y: 0, z: 0 },
        yaw: 0,
      });
    const back: number = balanced(body, extended);
    return AutoMovieMotionHumanRoot.travel({
      from: clock.at(rise[0]),
      to: clock.at(fall[1]),
      offset: (seconds: number): IAutoMovieMotionHumanRoot.IOffset => ({
        point: {
          x: 0,
          y: 0,
          z:
            -back *
            clock.envelope(rise, fall, seconds) *
            HumanPhysics.weightAt(window, seconds),
        },
        yaw: 0,
      }),
    });
  }

  /*
   * The hips' backward shift along the heading that puts the centre of mass of
   * an extended posture over the feet where they bear (`HumanBalance.shift`
   * within `HumanBalance.REACH`).
   * Parameter body: The body.
   * Parameter extended: The posture at a limb's fullest extension.
   * Returns: Metres, positive back.
   * `base` on `balance` when the nearest place of the hips the search reaches
   * still leaves the centre of mass outside the feet.
   */
  export function balanced(
    body: IAutoMovieMotionHumanBody,
    extended: IAutoMovieMotionHumanPosture,
  ): number {
    function shifted(b: number): IAutoMovieMotionHumanPosture {
      return AutoMovieMotionHumanRoot.place(extended, {
        point: { x: 0, y: 0, z: -b },
        yaw: 0,
      });
    }
    const back: number = HumanBalance.shift(
      body,
      shifted,
      // The extended posture is the caller's, so its hips may stand anywhere
      // the planted legs let them: a body tipped whole about its feet has
      // them most of a leg's length ahead.
      HumanBalance.REACH,
    );
    // No place of the hips holds the pose when the nearest one still leaves
    // the centre of mass outside the feet.
    const margin: number = HumanBalance.margin(body, shifted(back));
    if (back !== 0 && margin <= 0) {
      const ahead: number = HumanBalance.offset(body, shifted(back));
      throw new AutoMovieMotionHumanRefusal({
        kind: "base",
        axis: "balance",
        value: Number(ahead.toFixed(4)),
        feasible: { kind: "range", minimum: null, maximum: 0, unit: "m" },
        reason: `the extended pose cannot be balanced over the feet: with the hips ${(back * 1000).toFixed(0)} mm back, the nearest place the search reaches, the centre of mass still stands ${(ahead * 1000).toFixed(0)} mm ahead of the middle of the feet where they bear and ${(-margin * 1000).toFixed(0)} mm outside the feet`,
        fix: "pitch the trunk less, hold the limbs nearer, or give the body a support or a step",
      });
    }
    return back;
  }

  /* ------------------------------------------------------------------------
   * The hip hinge that brings work within the arms
   * ---------------------------------------------------------------------- */

  /*
   * A posture hinged forward about its hip joints' axis by an angle: a hip
   * hinge, the whole body above the legs pitched about the hip joints' axis,
   * with the thighs, knees and shins (or the seat) kept as the support, so the
   * hinge keeps the hip joints in place and the legs on their goals.
   * Parameter body: The body.
   * Parameter posture: The posture; its legs keep their goals.
   * Parameter degrees: The forward pitch about the hip axis, degrees.
   * Parameter hanging: The arms that hang free under gravity, as they hang before
   * the hinge (`hang`); none when absent.
   * Returns: The hinged posture.
   */
  export function lean(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    degrees: number,
    hanging: readonly IHanging[] = [],
  ): IAutoMovieMotionHumanPosture {
    const hip: IAxis = axis(body, posture);
    const hinged: IAutoMovieMotionHumanPosture = about(posture, hip.point, {
      pitch: degrees,
      roll: 0,
    });
    if (hanging.length === 0) return hinged;

    // A free arm hangs plumb from the shoulder the hinge carries: the arm
    // moves by the shoulder's displacement and keeps its world attitude.
    const rotation: IAutoMovieQuaternion =
      AutoMovieEngineQuaternion.fromAxisAngle(hip.axis, degrees);
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...hinged.limbs };
    for (const arm of hanging) {
      const shift: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        AutoMovieEngineVector3.add(
          hip.point,
          AutoMovieEngineQuaternion.rotateVector(
            rotation,
            AutoMovieEngineVector3.subtract(arm.shoulder, hip.point),
          ),
        ),
        arm.shoulder,
      );
      limbs[`${arm.side}Arm`] = {
        point: AutoMovieEngineVector3.add(arm.wrist, shift),
        bend: AutoMovieEngineVector3.add(arm.elbow, shift),
        rotation: arm.rotation,
      };
    }
    return { ...hinged, limbs };
  }

  /*
   * How a free arm hangs before a hinge: its shoulder, elbow and wrist joints
   * and its hand's attitude as the pose shows them, read once for the hinge to
   * carry (`lean`).
   * Parameter body: The body.
   * Parameter pose: The pose the arm hangs in, the act's entry.
   * Parameter side: The arm.
   * Returns: The hanging arm, world.
   */
  export function hang(
    body: IAutoMovieMotionHumanBody,
    pose: IAutoMoviePose,
    side: AutoMovieHumanSide,
  ): IHanging {
    const bones: ReturnType<typeof poseBones> = poseBones(
      body,
      pose,
      undefined,
      new Set<AutoMovieHumanoidBone>([
        `${side}UpperArm`,
        `${side}LowerArm`,
        `${side}Hand`,
      ]),
    );
    return {
      side,
      shoulder: bones.get(`${side}UpperArm`)!.worldPosition,
      elbow: bones.get(`${side}LowerArm`)!.worldPosition,
      wrist: bones.get(`${side}Hand`)!.worldPosition,
      rotation: bones.get(`${side}Hand`)!.worldRotation,
    };
  }

  /*
   * A base the hinge moves: without the windows in which the base declares
   * itself still (`still`, `legsStill`) whenever a hinge is asked. Inside a
   * legs-still window the display fits the legs once and keeps their joints
   * relative to the pelvis, on the premise that the root and the trunk do not
   * move; a hinge pitches the root, so a kept window would swing the planted
   * knees and feet with the pelvis instead of holding them.
   * Parameter base: The law's base plan.
   * Parameter degrees: The deepest hinge the law asks, degrees.
   * Returns: The base, its still windows dropped when the hinge is positive.
   */
  export function moving(
    base: IAutoMovieMotionHumanActionPlan,
    degrees: number,
  ): IAutoMovieMotionHumanActionPlan {
    if (degrees <= 0) return base;
    const { still: _still, legsStill: _legsStill, ...hinged } = base;
    return hinged;
  }

  /*
   * The least hinge that brings every asked wrist within its arm.
   *
   * The angle is found in closed form: a shoulder turned by `θ` about the hip
   * axis lies `|s|² + |d|² - 2 (A cos θ + B sin θ + C)` squared from a wrist,
   * where `s` and `d` run from the axis to the shoulder and to the wrist, `C`
   * is the part along the axis and `A`, `B` are `d` read along the shoulder's
   * offset across the axis and along that offset turned a right angle forward.
   * Each wrist is reached on one interval of `θ`, and the hinge is the least
   * angle in all of them, at most the hip flexion the legs leave (`hipRoom`).
   * Parameter context: The action's context; its entry posture is hinged.
   * Parameter wrists: The wrists asked, each with its arm and attitude.
   * Returns: The hinge, degrees.
   * When no hinge within the hip's remaining flexion
   * reaches every wrist.
   */
  export function least(
    context: IAutoMovieMotionHumanActionContext<object>,
    wrists: readonly IWrist[],
  ): number {
    return hingeWithin(
      context.body,
      context.entry.posture,
      wrists,
      context.subject,
      "prop",
    );
  }

  /*
   * The least hinge about the hip joints' axis that brings every wrist within
   * its reach of its shoulder on a posture, in the closed form `least`
   * describes.
   * Parameter body: The body.
   * Parameter posture: The posture hinged.
   * Parameter wrists: The wrists, each with its arm and, optionally, the
   * shoulder-to-wrist distance it may use.
   * Parameter subject: The performer, for the refusal.
   * Parameter field: The refused field's axis.
   * Returns: The hinge, degrees, at least 0.
   * `reach` on `field` when no hinge within the hip's remaining flexion
   * reaches every wrist.
   */
  export function hingeWithin(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    wrists: readonly IWrist[],
    subject: string,
    field: string,
  ): number {
    const hip: IAxis = axis(body, posture);
    const range: number = (Math.PI / 180) * hinge(body, posture);
    let low: number = 0;
    let high: number = range;
    for (const w of wrists) {
      const arm: number =
        w.reach ?? body.measure.upperArm + body.measure.forearm;
      const s: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        w.from ?? shoulder(body, posture, w.side),
        hip.point,
      );
      const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
        hip.axis,
        AutoMovieEngineVector3.dot(s, hip.axis),
      );
      const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        s,
        along,
      );
      const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        w.point,
        hip.point,
      );
      const a: number = AutoMovieEngineVector3.dot(d, across);
      const b: number = AutoMovieEngineVector3.dot(
        d,
        AutoMovieEngineVector3.cross(hip.axis, across),
      );
      const k: number =
        (AutoMovieEngineVector3.dot(s, s) +
          AutoMovieEngineVector3.dot(d, d) -
          arm * arm) /
          2 -
        AutoMovieEngineVector3.dot(d, along);
      const r: number = Math.hypot(a, b);

      // Every pitch reaches when even the farthest turn does.
      if (k <= -r) continue;
      const centre: number = Math.atan2(b, a);
      const half: number = k > r ? -1 : Math.acos(k / r);
      const admitted: readonly [number, number] = [low, high];
      low = Math.max(low, centre - half);
      high = Math.min(high, centre + half);
      if (low > high) {
        const nearest: number = Math.min(range, Math.max(0, centre));
        const gap: number = Math.sqrt(
          Math.max(
            0,
            AutoMovieEngineVector3.dot(s, s) +
              AutoMovieEngineVector3.dot(d, d) -
              2 * (a * Math.cos(nearest) + b * Math.sin(nearest)) -
              2 * AutoMovieEngineVector3.dot(d, along),
          ),
        );
        // The goal moved along its approach by the largest offset any
        // hinge the other goals admit still reaches: negative when the
        // goal must come nearer.
        const offset: number = feasibleOffset(
          hip,
          { along, across, s },
          w,
          arm,
          admitted,
        );
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: field,
          value: 0,
          feasible: {
            kind: "range",
            minimum: null,
            maximum: offset,
            unit: "m",
          },
          reason: `${subject}: no hinge at the hips within their range brings the ${w.from === undefined ? `${w.side} wrist within the arm` : "head point onto the goal"}; it stays ${(gap - arm).toFixed(3)} m beyond the ${arm.toFixed(3)} m it may use, and the goal reaches only up to ${offset.toFixed(3)} m along its approach`,
          fix: "move the goal by the feasible offset along its approach, or step or kneel closer first",
        });
      }
    }
    return (low * 180) / Math.PI;
  }

  /*
   * The least forward hinge about the hip joints' axis that brings one wrist
   * within its reach of its shoulder on a posture, in the closed form `least`
   * describes, with no bound from the hips' range.
   * Parameter body: The body.
   * Parameter posture: The posture hinged.
   * Parameter wrist: The wrist, its arm and, optionally, the reach it may use.
   * Returns: Degrees, at least 0; `Infinity` when no turn about the axis
   * brings the wrist within reach.
   */
  export function hingeNeeded(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    wrist: IWrist,
  ): number {
    const hip: IAxis = axis(body, posture);
    const arm: number =
      wrist.reach ?? body.measure.upperArm + body.measure.forearm;
    const s: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      wrist.from ?? shoulder(body, posture, wrist.side),
      hip.point,
    );
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      hip.axis,
      AutoMovieEngineVector3.dot(s, hip.axis),
    );
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(s, along);
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      wrist.point,
      hip.point,
    );
    const a: number = AutoMovieEngineVector3.dot(d, across);
    const b: number = AutoMovieEngineVector3.dot(
      d,
      AutoMovieEngineVector3.cross(hip.axis, across),
    );
    const k: number =
      (AutoMovieEngineVector3.dot(s, s) +
        AutoMovieEngineVector3.dot(d, d) -
        arm * arm) /
        2 -
      AutoMovieEngineVector3.dot(d, along);
    const r: number = Math.hypot(a, b);
    // Every turn reaches, or none does.
    if (k <= -r) return 0;
    if (k > r) return Infinity;
    // The wrist is reached on [centre - half, centre + half], once a turn.
    const centre: number = Math.atan2(b, a);
    const half: number = Math.acos(k / r);
    const low: number = centre - half;
    const high: number = centre + half;
    if (low <= 0 && high >= 0) return 0;
    return ((low > 0 ? low : low + 2 * Math.PI) * 180) / Math.PI;
  }

  /*
   * The forward hinge about the hip joints' axis that carries a point of the
   * trunk nearest a goal, within the hip flexion the legs leave: the point
   * moves on a circle about the axis, so the nearest place is where its part
   * across the axis points at the goal's, `atan2(d · (axis × s⊥), d · s⊥)`,
   * clamped to the room.
   * Parameter body: The body.
   * Parameter posture: The posture hinged.
   * Parameter carried: The point carried by the trunk, world metres.
   * Parameter goal: The goal, world metres.
   * Returns: Degrees, from 0 to the hip room.
   */
  export function hingeNearest(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    carried: IAutoMovieVector3,
    goal: IAutoMovieVector3,
  ): number {
    const hip: IAxis = axis(body, posture);
    const s: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      carried,
      hip.point,
    );
    const across: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      s,
      AutoMovieEngineVector3.scale(
        hip.axis,
        AutoMovieEngineVector3.dot(s, hip.axis),
      ),
    );
    const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      goal,
      hip.point,
    );
    const centre: number =
      (Math.atan2(
        AutoMovieEngineVector3.dot(
          d,
          AutoMovieEngineVector3.cross(hip.axis, across),
        ),
        AutoMovieEngineVector3.dot(d, across),
      ) *
        180) /
      Math.PI;
    return Math.min(hinge(body, posture), Math.max(0, centre));
  }

  /*
   * The hip flexion a posture's planted legs leave a forward hinge, degrees:
   * `pelvisLimit` over the leg goals' ankles less the pelvis's own pitch;
   * `HIP_FLEXION` when the posture holds no leg goals.
   * Parameter body: The body.
   * Parameter posture: The posture.
   * Returns: Degrees, at least 0.
   */
  export function hingeRoom(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
  ): number {
    return hinge(body, posture);
  }

  /*
   * A free arm as it hangs before a hinge (`hang`), world.
   */
  export interface IHanging {
    /*
     * The arm.
     */
    side: AutoMovieHumanSide;

    /*
     * The shoulder joint.
     */
    shoulder: IAutoMovieVector3;

    /*
     * The elbow joint.
     */
    elbow: IAutoMovieVector3;

    /*
     * The wrist joint.
     */
    wrist: IAutoMovieVector3;

    /*
     * The hand's attitude.
     */
    rotation: IAutoMovieQuaternion;
  }

  /*
   * A wrist a law asks of an arm.
   */
  export interface IWrist {
    /*
     * The arm.
     */
    side: AutoMovieHumanSide;

    /*
     * The wrist, world metres.
     */
    point: IAutoMovieVector3;

    /*
     * The hand's attitude, world.
     */
    rotation: IAutoMovieQuaternion;

    /*
     * The shoulder-to-wrist distance the arm may use, metres; the whole arm
     * (upper arm plus forearm) when absent. For a point carried by the trunk
     * itself (`from`), how near it must come to `point`.
     */
    reach?: number;

    /*
     * The point the hinge carries toward `point`, world metres, when it is not
     * the arm's shoulder: a head point, which the hinge brings within `reach`
     * of the goal itself.
     */
    from?: IAutoMovieVector3;

    /*
     * The world unit direction the goal arrives along, which a refusal
     * reports the feasible offset on; the line from the carried point toward
     * `point` when absent.
     */
    approach?: IAutoMovieVector3;
  }

  /*
   * The lumbar, thoracic and cervical weights of a share over the spine.
   */
  export interface ISpinal {
    /*
     * The lumbar joint's (`spine`) weight, not negative.
     */
    lumbar: number;

    /*
     * The thoracic joint's (`chest`) weight, not negative.
     */
    thoracic: number;

    /*
     * The cervical joint's (`neck`) weight, not negative.
     */
    cervical: number;
  }
}

/*
 * The record of `RHYTHM`'s shares.
 */
interface IRhythm {
  pelvis: number;
  lumbar: number;
  thorax: number;
}

/*
 * The hip joints' axis: a point on it and its unit direction, world.
 */
interface IAxis {
  /*
   * The joints' midpoint, metres.
   */
  point: IAutoMovieVector3;

  /*
   * Unit direction from the right joint to the left.
   */
  axis: IAutoMovieVector3;
}

/*
 * One freedom's range, or none.
 */
type Limits = NonNullable<
  ReturnType<typeof AutoMovieEngineKinematics.getConstraint>
>["twist"];

/*
 * The leg channels a crouch may plant.
 */
type LegChannel = "leftLeg" | "rightLeg";

/*
 * The spinal joints a lean bends, lumbar to cervical.
 */
type SpinalBone = "spine" | "chest" | "neck";

/*
 * The spinal joints a lean bends, lumbar to cervical.
 */
const SPINAL: readonly SpinalBone[] = ["spine", "chest", "neck"];

/*
 * Each spinal joint's segment in the weights.
 */
const SEGMENT: Readonly<Record<SpinalBone, keyof HumanTrunkPose.ISpinal>> = {
  spine: "lumbar",
  chest: "thoracic",
  neck: "cervical",
};

/*
 * The angles of a bone the record holds none for.
 */
const ZERO: readonly [number, number, number] = [0, 0, 0];

/*
 * The root a posture would have with its pelvis level, its hips where they
 * are.
 */
function level(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): IAutoMovieVector3 {
  const hips: IAutoMovieVector3 = body.rest.get("hips")!;
  return AutoMovieEngineVector3.subtract(
    AutoMovieEngineVector3.add(
      posture.root,
      AutoMovieEngineQuaternion.rotateVector(
        humanPostureHeading(posture),
        hips,
      ),
    ),
    HumanFrame.point({ origin: { x: 0, y: 0, z: 0 }, yaw: posture.yaw }, hips),
  );
}

/*
 * The hip joints' axis of a posture: their midpoint and the unit direction
 * from the right joint to the left.
 */
function axis(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): IAxis {
  const heading: IAutoMovieQuaternion = humanPostureHeading(posture);
  const left: IAutoMovieVector3 = body.rest.get("leftUpperLeg")!;
  const right: IAutoMovieVector3 = body.rest.get("rightUpperLeg")!;
  return {
    point: AutoMovieEngineVector3.add(
      posture.root,
      AutoMovieEngineQuaternion.rotateVector(
        heading,
        AutoMovieEngineVector3.lerp(left, right, 0.5),
      ),
    ),
    axis: AutoMovieEngineQuaternion.rotateVector(
      heading,
      AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.subtract(left, right),
      ),
    ),
  };
}

/*
 * The largest offset, metres, by which a refused goal moved along its
 * approach is reached by some hinge in `admitted` (radians): the carried point
 * at hinge θ is `H + along + across cos θ + (axis × across) sin θ`, and the
 * goal `t + s·a` lies within `reach` of it for `s` up to `−c·a + √((c·a)² −
 * |c|² + reach²)` with `c = t − P(θ)`, a closed form per hinge. The hinges are
 * read on a grid of `OFFSET_GRID` intervals and the best refined by Brent's
 * method (Brent 1973). The approach is the goal's, or the line from the
 * carried point at the nearest hinge toward the goal. Where no hinge's line
 * meets the reach at all, the offset of the line's closest approach to the
 * carried point is returned, which still falls short.
 */
function feasibleOffset(
  hip: IAxis,
  arm: IArmAbout,
  goal: HumanTrunkPose.IWrist,
  reach: number,
  admitted: readonly [number, number],
): number {
  const side: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
    hip.axis,
    arm.across,
  );
  function carried(theta: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(hip.point, arm.along),
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(arm.across, Math.cos(theta)),
        AutoMovieEngineVector3.scale(side, Math.sin(theta)),
      ),
    );
  }
  const d: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    goal.point,
    hip.point,
  );
  const lo: number = admitted[0];
  const hi: number = admitted[1];
  const nearest: number = Math.min(
    hi,
    Math.max(
      lo,
      Math.atan2(
        AutoMovieEngineVector3.dot(d, side),
        AutoMovieEngineVector3.dot(d, arm.across),
      ),
    ),
  );
  const direction: IAutoMovieVector3 =
    goal.approach ??
    AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(goal.point, carried(nearest)),
    );
  function largest(theta: number): number {
    const c: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      goal.point,
      carried(theta),
    );
    const along: number = AutoMovieEngineVector3.dot(c, direction);
    const disc: number =
      along * along - AutoMovieEngineVector3.dot(c, c) + reach * reach;
    return disc < 0 ? -Infinity : -along + Math.sqrt(disc);
  }
  const step: number = (hi - lo) / OFFSET_GRID;
  let best: number = 0;
  let most: number = -Infinity;
  for (let i: number = 0; i <= OFFSET_GRID; ++i) {
    const value: number = largest(lo + i * step);
    if (value > most) {
      most = value;
      best = i;
    }
  }
  if (most === -Infinity) {
    const c: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      goal.point,
      carried(nearest),
    );
    return -AutoMovieEngineVector3.dot(c, direction);
  }
  if (step === 0) return most;
  const found: ReturnType<typeof minimizeHumanBrent> = minimizeHumanBrent(
    (theta: number): number => {
      const value: number = largest(theta);
      return value === -Infinity ? -most : -value;
    },
    lo + Math.max(0, best - 1) * step,
    lo + Math.min(OFFSET_GRID, best + 1) * step,
    OFFSET_RADIANS,
  );
  return Math.max(most, -found.value);
}

/*
 * The carried point's place about the hip axis: its part along the axis,
 * its part across it (both from the axis's point) and their sum.
 */
interface IArmAbout {
  along: IAutoMovieVector3;
  across: IAutoMovieVector3;
  s: IAutoMovieVector3;
}

/*
 * How many intervals of the admitted hinges `feasibleOffset` reads before
 * Brent's method refines the best.
 */
const OFFSET_GRID: number = 32;

/*
 * The hinge tolerance of that refinement, radians: a thousandth of a degree.
 */
const OFFSET_RADIANS: number = (1e-3 * Math.PI) / 180;

/*
 * The hip flexion the legs leave the hinge, degrees: `pelvisLimit` over the
 * leg goals' ankles, less the pelvis's own pitch; the whole margin of the
 * hip's range when the posture holds no leg goals.
 */
function hinge(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
): number {
  const left: IAutoMovieVector3 | undefined = posture.limbs.leftLeg?.point;
  const right: IAutoMovieVector3 | undefined = posture.limbs.rightLeg?.point;
  if (left === undefined || right === undefined)
    return HumanTrunkPose.HIP_FLEXION;
  return Math.max(
    0,
    HumanTrunkPose.pelvisLimit(body, level(body, posture), posture.yaw, {
      left,
      right,
    }) - posture.pitch,
  );
}

/*
 * An arm's shoulder joint on a posture, world metres: the trunk's forward
 * kinematics alone, since the shoulder joint rides only the root and the
 * directly set joints.
 */
function shoulder(
  body: IAutoMovieMotionHumanBody,
  posture: IAutoMovieMotionHumanPosture,
  side: AutoMovieHumanSide,
): IAutoMovieVector3 {
  const bone: AutoMovieHumanoidBone = `${side}UpperArm`;
  return poseBones(
    body,
    authoredHumanTrunkPose(body, posture, posture.joints),
    prepareHumanPoseResolution.read(undefined),
    new Set<AutoMovieHumanoidBone>([bone]),
  ).get(bone)!.worldPosition;
}

/*
 * A joint's flexion limit in the range table, degrees; 0 where the joint has
 * no flexion range (`AutoMovieMotionHumanRange.limit`, read here directly so
 * the solver imports no owner that reads it back).
 */
function flexionLimit(bone: AutoMovieHumanoidBone): number {
  return AutoMovieEngineDefaultHumanoidRom[bone]?.flexion?.max ?? 0;
}

/*
 * A joint's range on this body's rig.
 */
function constraint(
  body: IAutoMovieMotionHumanBody,
  bone: AutoMovieHumanoidBone,
): ReturnType<typeof AutoMovieEngineKinematics.getConstraint> {
  return AutoMovieEngineKinematics.getConstraint(
    bone,
    readHumanBone(body, bone)?.constraint ?? null,
  );
}

/*
 * An angle moved a share of the way to its range's end on the side `sign *
 * share` points to.
 */
function toward(
  was: number,
  limits: Limits | undefined,
  sign: number,
  share: number,
): number {
  return limits === null || limits === undefined
    ? was
    : was +
        Math.abs(share) * ((sign * share > 0 ? limits.max : limits.min) - was);
}

/*
 * An angle clamped to its range; the present angle where there is none.
 */
function within(
  value: number,
  was: number,
  limits: Limits | undefined,
): number {
  return limits === null || limits === undefined
    ? was
    : Math.min(limits.max, Math.max(limits.min, value));
}
