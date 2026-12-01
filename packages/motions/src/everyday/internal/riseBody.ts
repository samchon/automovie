import {
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmAngles,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanRise,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanAuditSkin } from "../../audit/internal/AutoMovieMotionHumanAuditSkin";
import { AutoMovieMotionHumanArmAngles } from "../../compose/internal/AutoMovieMotionHumanArmAngles";
import { AutoMovieMotionHumanArmChain } from "../../compose/internal/AutoMovieMotionHumanArmChain";
import { courseHumanLegs } from "../../compose/internal/courseHumanLegs";
import type { stand } from "../../compose/locomotion/stand";
import { blendHumanJoint } from "../../posture/internal/blendHumanJoint";
import { lowerHumanPosture } from "../../posture/internal/lowerHumanPosture";
import { poseBones } from "../../posture/internal/poseBones";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { HumanTrunk } from "./HumanTrunk";
import type { prepareRiseFeet } from "./prepareRiseFeet";
import { prepareRisePalmRoll } from "./prepareRisePalmRoll";
import { prepareSeatedPalms } from "./prepareSeatedPalms";
import type { prepareSeatedRoot } from "./prepareSeatedRoot";
import { riseRested } from "./riseRested";
import { seated } from "./seated";
import { seatedHands } from "./seatedHands";
import type { seatedHandsThighs } from "./seatedHandsThighs";

/*
 * A rise's body at a second (`rise.plan`): the edging forward and the feet
 * drawn back while seated, then the seat socket's path forward and up over the
 * drawn feet with the trunk flexing and returning upright, the legs planned
 * once over the rise, the hands resting on the thighs or the armrests and
 * leaving them, the palms rolled as they bear and the bearing arm chain
 * continued until they are released. Read from the plan's context, body, seat
 * course, feet and timing.
 * Parameter scope: What the plan's body is read from.
 * Returns: The risen posture at a second, and the hands that settle onto
 * their rests while the feet are drawn.
 */
export function riseBody(scope: riseBody.IScope): riseBody.IBody {
  const {
    context,
    body,
    yaw,
    pitch0,
    relaxed,
    legged,
    legsAt,
    rests,
    entryRoot,
    edged,
    edging,
    begin,
    goal,
    drawn,
    swings,
    prepared,
    away,
    rising,
    flex,
    pitchAt,
    peak,
    duration,
    seatOff,
    releasing,
    released,
    STOOD,
    LAG,
  }: riseBody.IScope = scope;
  // The rising body with its legs' goals at a second, before the hands.
  function bodyAt(t: number): IAutoMovieMotionHumanPosture {
    const joints: IAutoMovieMotionHumanPosture["joints"] = { ...relaxed };
    if (t < prepared) {
      const socket: IAutoMovieVector3 =
        edged !== undefined
          ? edged(AutoMovieEngineMotionSampling.minimumJerkShare(t / edging))
          : begin;
      const root: IAutoMovieVector3 = entryRoot(socket);
      return {
        root,
        yaw,
        pitch: pitch0,
        roll: 0,
        joints,
        limbs: legsAt(root, t),
      };
    }
    const u: number = t - prepared;
    const forward: number = AutoMovieEngineMotionSampling.minimumJerkShare(
      (u - away) / (STOOD * rising - away),
    );
    const up: number = AutoMovieEngineMotionSampling.minimumJerkShare(
      (u - away - LAG * rising) / ((STOOD - LAG) * rising - away),
    );
    const socket: IAutoMovieVector3 = {
      x: begin.x + (goal.x - begin.x) * forward,
      y: begin.y + (goal.y - begin.y) * up,
      z: begin.z + (goal.z - begin.z) * forward,
    };
    const pitch: number =
      u < flex
        ? pitchAt(u, peak)
        : peak *
          (1 -
            AutoMovieEngineMotionSampling.minimumJerkShare(
              (u - flex) / (rising - flex),
            ));
    const tilt: ReturnType<typeof HumanTrunk.incline> = HumanTrunk.incline(
      joints,
      pitch,
      HumanTrunk.pelvisLimit(
        body,
        seated.root(body, socket, { yaw, pitch: 0, roll: 0 }),
        yaw,
        drawn,
      ),
    );
    const root: IAutoMovieVector3 = seated.root(body, socket, {
      yaw,
      pitch: tilt.pitch,
      roll: 0,
    });
    return {
      root,
      yaw,
      pitch: tilt.pitch,
      roll: 0,
      joints: tilt.joints,
      limbs: legged(root, drawn),
    };
  }
  // The legs planned once over the rise from the legs it is entered with,
  // on the lowered body the hands rest on (`courseHumanLegs`): every reader
  // places the thighs the hands lie on alike.
  const legs: courseHumanLegs.Seeded = courseHumanLegs({
    body,
    posture: (t: number): IAutoMovieMotionHumanPosture =>
      lowerHumanPosture(body, bodyAt(t)),
    span: { start: 0, end: duration },
    instants: [prepared, seatOff],
    entry: context.entry.pose,
  });
  // The palms bear where they lie as the rise begins (`seated.entered`) and
  // stay there as the trunk leans over them: a bearing hand does not slide
  // along its thigh.
  const entered: seatedHandsThighs.Slides = {};
  for (const side of ["left", "right"] as const)
    if (rests?.[side] === undefined)
      entered[side] = Math.max(
        0,
        seated.entered(body, context.entry.pose, side),
      );
  // A palm resting on its thigh is laid where its flat hand reaches past the
  // palm toward the thigh, and that reach is the flat shape's alone; the
  // thigh's skin rides its bone. Both are measured once for the rise, as a
  // bone attachment keeps its local frame and only the bone moves (Godot
  // `BoneAttachment3D`), so a read of a second places them on the thighs it
  // reads and resolves no hand.
  const palms: seatedHandsThighs.PalmRests | undefined =
    entered.left === undefined && entered.right === undefined
      ? undefined
      : prepareSeatedPalms(body, context.entry.posture);
  // A palm kept where it rested leaves its arm's reach when the drawn foot
  // lowers the knee under it: the arm straightens and the hand stands off the
  // thigh until the trunk leans over it. Each palm therefore slides back along
  // its thigh over its own foot's swing, to the farthest slide whose wrist
  // lies within the arm's softened reach of its shoulder: the shoulder-to-
  // elbow and elbow-to-wrist lengths summed and scaled by the soften ratio at
  // which a two-bone chain starts falling behind its target before it goes
  // flat (`SOFTEN`; ozz-animation `IKTwoBoneJob::soften`), so the arm bears
  // bent, never locked straight. The slide is found once, on the body with its
  // feet drawn (`prepared`), before the trunk leans.
  const reached: seatedHandsThighs.Slides = reachable();
  function reachable(): seatedHandsThighs.Slides {
    const out: seatedHandsThighs.Slides = { ...entered };
    const sides: AutoMovieHumanSide[] = (["left", "right"] as const).filter(
      (side: AutoMovieHumanSide): boolean => (entered[side] ?? 0) > 0,
    );
    if (sides.length === 0) return out;
    const lowered: IAutoMovieMotionHumanPosture = riseRested(
      body,
      legs(bodyAt(prepared), prepared),
      rests,
      yaw,
      0,
    );
    const drawnBones: ReturnType<typeof poseBones> = poseBones(
      body,
      resolveHumanPosture(body, lowered),
    );
    for (const side of sides) {
      const shoulder: IAutoMovieVector3 = drawnBones.get(
        `${side}UpperArm`,
      )!.worldPosition;
      const elbow: IAutoMovieVector3 = drawnBones.get(
        `${side}LowerArm`,
      )!.worldPosition;
      const span: number =
        SOFTEN *
        (AutoMovieEngineVector3.distance(shoulder, elbow) +
          AutoMovieEngineVector3.distance(
            elbow,
            drawnBones.get(`${side}Hand`)!.worldPosition,
          ));
      // Whether the wrist laid at a slide lies beyond the softened reach.
      const far = (slide: number): boolean =>
        AutoMovieEngineVector3.distance(
          seatedHands.hands(body, lowered, side, undefined, undefined, palms, {
            [side]: slide,
          })[`${side}Arm`]!.point,
          shoulder,
        ) > span;
      let near: number = 0;
      let beyond: number = entered[side]!;
      if (!far(beyond)) continue;
      if (far(near)) {
        out[side] = 0;
        continue;
      }
      while (beyond - near > SLIDE_RESOLUTION) {
        const middle: number = (near + beyond) / 2;
        if (far(middle)) beyond = middle;
        else near = middle;
      }
      out[side] = near;
    }
    return out;
  }
  // Each palm's slide at a second: where it rested, eased over its own foot's
  // swing to the slide its arm reaches.
  function kept(t: number): seatedHandsThighs.Slides {
    const out: seatedHandsThighs.Slides = {};
    for (const side of ["left", "right"] as const) {
      const from: number | undefined = entered[side];
      if (from === undefined) continue;
      const to: number = reached[side] ?? from;
      const [start, end]: readonly [number, number] = swings[side] ?? [
        0,
        prepared,
      ];
      out[side] =
        to === from || end <= start
          ? from
          : from +
            (to - from) *
              AutoMovieEngineMotionSampling.minimumJerkShare(
                (t - start) / (end - start),
              );
    }
    return out;
  }
  function risingPosture(seconds: number): IAutoMovieMotionHumanPosture {
    const t: number = Math.min(duration, Math.max(0, seconds));
    return riseRested(
      body,
      legs(bodyAt(t), t),
      rests,
      yaw,
      t < prepared
        ? 1
        : 1 -
            AutoMovieEngineMotionSampling.minimumJerkShare(
              (t - prepared - away) / releasing,
            ),
      undefined,
      undefined,
      kept(t),
      palms,
    );
  }
  const palmRoll: ReturnType<typeof prepareRisePalmRoll> = prepareRisePalmRoll(
    body,
    risingPosture(seatOff),
    (["left", "right"] as const).filter(
      (side: AutoMovieHumanSide): boolean => rests?.[side] === undefined,
    ),
  );
  function supported(t: number): IAutoMovieMotionHumanPosture {
    return palmRoll(
      risingPosture(t),
      AutoMovieEngineMotionSampling.minimumJerkShare((t - prepared) / away) *
        (1 -
          AutoMovieEngineMotionSampling.minimumJerkShare(
            (t - seatOff) / releasing,
          )),
    );
  }
  // The hands bear on the thighs or the armrests and leave them on the
  // fitted course (`AutoMovieMotionHumanArmChain.continued`), each instant
  // continuing the swivel the one before chose, and the course planning any
  // change of elbow path it meets. The course fits the hands' rest at its
  // instants once, as the plan is made, and writes the arms and digits it
  // fitted (`angles`), so a second reads only the rising body beneath them:
  // the hands' rest on the moving thighs is solved at the course's instants,
  // never per read.
  const bearing: (
    seconds: number,
    now?: IAutoMovieMotionHumanPosture,
  ) => IAutoMovieMotionHumanPosture = AutoMovieMotionHumanArmChain.continued(
    body,
    released,
    supported,
    ["left", "right"],
    "angles",
  );
  // The rising body at a second with no hands resting: the base the course's
  // arms are written on.
  function bare(seconds: number): IAutoMovieMotionHumanPosture {
    const t: number = Math.min(duration, Math.max(0, seconds));
    return riseRested(body, legs(bodyAt(t), t), rests, yaw, 0);
  }
  // The release's last stretch hands each arm over from its fitted course to
  // the hanging arm the rise stands with from `released` on (`risingPosture`):
  // its joints and its digits' eased onto the hanging ones by an IK weight
  // falling to nothing (ozz-animation `IKTwoBoneJob::weight`, which lerps the
  // IK correction toward identity, `ik_two_bone_job.cc`; Godot's modifier
  // `influence`, `Skeleton3D`), so a read meets the standing arm at `released`
  // exactly instead of jumping to its twist. Over that stretch the course's
  // target is already by the hanging hand, so the easing turns the arm about
  // the hand rather than moving the hand onto the thigh.
  const hanging: IAutoMovieMotionHumanPosture["joints"] = bare(released).joints;
  const handover: number = released - HANDOVER * releasing;
  // A hand the rise is entered with off the rest its course lays at the start
  // (farther than the skin the tangle audit allows) settles onto it while the
  // feet are drawn: its arm eased from the entered one onto the course by an
  // IK weight rising from nothing, as the release hands it over at the end,
  // instead of snapping there in the entry's cut. A hand entered at its rest
  // is read on the course from the start, as before.
  const settles: Partial<Record<AutoMovieHumanSide, true>> = {};
  const entering: IAutoMovieMotionHumanPosture["joints"] = {};
  if (prepared > 0) {
    const hands: ReadonlySet<AutoMovieHumanoidBone> = new Set([
      "leftHand",
      "rightHand",
    ]);
    const laid: ReturnType<typeof poseBones> = poseBones(
      body,
      resolveHumanPosture(body, bearing(0, bare(0))),
      undefined,
      hands,
    );
    const shown: ReturnType<typeof poseBones> = poseBones(
      body,
      context.entry.pose,
      undefined,
      hands,
    );
    for (const side of ["left", "right"] as const) {
      if (
        AutoMovieEngineVector3.distance(
          laid.get(`${side}Hand`)!.worldPosition,
          shown.get(`${side}Hand`)!.worldPosition,
        ) <= AutoMovieMotionHumanAuditSkin.BUILT
      )
        continue;
      settles[side] = true;
      const arm: IAutoMovieMotionHumanArmAngles.IAngles =
        AutoMovieMotionHumanArmAngles.angles(context.entry.pose, side);
      entering[`${side}UpperArm`] = arm.upper;
      entering[`${side}LowerArm`] = arm.lower;
      entering[`${side}Hand`] = arm.hand;
      for (const [bone, angles] of Object.entries(arm.fingers ?? {}))
        if (angles !== undefined)
          entering[bone as AutoMovieHumanoidBone] = angles;
    }
  }
  function rose(seconds: number): IAutoMovieMotionHumanPosture {
    if (seconds >= released) return risingPosture(seconds);
    const fitted: IAutoMovieMotionHumanPosture = bearing(
      seconds,
      bare(seconds),
    );
    if (seconds < prepared && (settles.left || settles.right))
      return eased(
        fitted,
        AutoMovieEngineMotionSampling.minimumJerkShare(seconds / prepared),
        (bone: AutoMovieHumanoidBone): boolean =>
          settles[bone.startsWith("left") ? "left" : "right"] === true,
        (bone: AutoMovieHumanoidBone) => entering[bone] ?? fitted.joints[bone]!,
        (bone: AutoMovieHumanoidBone) => fitted.joints[bone]!,
      );
    if (seconds <= handover) return fitted;
    return eased(
      fitted,
      AutoMovieEngineMotionSampling.minimumJerkShare(
        (seconds - handover) / (released - handover),
      ),
      (): boolean => true,
      (bone: AutoMovieHumanoidBone) => fitted.joints[bone]!,
      (bone: AutoMovieHumanoidBone) => hanging[bone] ?? REST,
    );
  }
  // A posture with its arms' and digits' joints eased from one set to another
  // by a weight, the arm links on their own joints' arcs (`blendHumanJoint`)
  // and the digits angle by angle, as the course plays them.
  function eased(
    posture: IAutoMovieMotionHumanPosture,
    weight: number,
    eases: (bone: AutoMovieHumanoidBone) => boolean,
    from: (bone: AutoMovieHumanoidBone) => readonly [number, number, number],
    to: (bone: AutoMovieHumanoidBone) => readonly [number, number, number],
  ): IAutoMovieMotionHumanPosture {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    for (const bone of Object.keys(posture.joints) as AutoMovieHumanoidBone[]) {
      if (!RELEASED.test(bone) || !eases(bone)) continue;
      const a: readonly [number, number, number] = from(bone);
      const b: readonly [number, number, number] = to(bone);
      joints[bone] = LINKED.test(bone)
        ? blendHumanJoint.between(body, bone, a, b)(weight)
        : [
            a[0] + (b[0] - a[0]) * weight,
            a[1] + (b[1] - a[1]) * weight,
            a[2] + (b[2] - a[2]) * weight,
          ];
    }
    return { ...posture, joints };
  }

  return { posture: rose, settles };
}

/*
 * What a rise's body reads.
 */
export namespace riseBody {
  /*
   * A rise's body.
   */
  export interface IBody {
    /*
     * The risen posture at a second since the rise's start.
     */
    posture: (seconds: number) => IAutoMovieMotionHumanPosture;

    /*
     * The hands entered off their rests, which settle onto them while the
     * feet are drawn (`prepared`).
     */
    settles: Partial<Record<AutoMovieHumanSide, true>>;
  }

  /*
   * What a rise plan reads its body from.
   */
  export interface IScope {
    /*
     * The action's context.
     */
    context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanRise.IParams>;

    /*
     * The body.
     */
    body: IAutoMovieMotionHumanBody;

    /*
     * The seated heading, degrees.
     */
    yaw: number;

    /*
     * The entry's trunk pitch, degrees.
     */
    pitch0: number;

    /*
     * The relaxed upright joints.
     */
    relaxed: IAutoMovieMotionHumanPosture["joints"];

    /*
     * The legs' goals on a root over set feet (`stand.prepareLegs`).
     */
    legged: ReturnType<typeof stand.prepareLegs>;

    /*
     * The legs while the feet are drawn back (`prepareRiseFeet`).
     */
    legsAt: ReturnType<typeof prepareRiseFeet>;

    /*
     * The seat's armrests the hands push on, if any.
     */
    rests: IAutoMovieMotionHumanBase.ISeat["armrests"];

    /*
     * The seated root from a socket (`prepareSeatedRoot`).
     */
    entryRoot: ReturnType<typeof prepareSeatedRoot>;

    /*
     * The socket's edging forward on the seat, if it edges.
     */
    edged: ReturnType<typeof AutoMovieEngineVector3.prepareLerp> | undefined;

    /*
     * The edging's seconds.
     */
    edging: number;

    /*
     * The socket where the rise begins.
     */
    begin: IAutoMovieVector3;

    /*
     * The socket where the rise stands.
     */
    goal: IAutoMovieVector3;

    /*
     * The drawn feet.
     */
    drawn: Record<AutoMovieHumanSide, IAutoMovieVector3>;

    /*
     * Each drawn foot's swing back, seconds; none for a foot left where it
     * was.
     */
    swings: Partial<Record<AutoMovieHumanSide, readonly [number, number]>>;

    /*
     * The seconds before the rise, edging and drawing the feet.
     */
    prepared: number;

    /*
     * The rise's seconds to seat-off.
     */
    away: number;

    /*
     * The rise's seconds.
     */
    rising: number;

    /*
     * The trunk's flexion seconds.
     */
    flex: number;

    /*
     * The trunk's pitch while it flexes.
     * Parameter t: Seconds of the rise.
     * Parameter peak: The peak flexion, degrees.
     * Returns: The pitch, degrees.
     */
    pitchAt: (t: number, peak: number) => number;

    /*
     * The peak trunk flexion, degrees.
     */
    peak: number;

    /*
     * The plan's seconds.
     */
    duration: number;

    /*
     * Seat-off, seconds.
     */
    seatOff: number;

    /*
     * The hands' release's seconds.
     */
    releasing: number;

    /*
     * When the hands are released, seconds.
     */
    released: number;

    /*
     * The share of the rise at which the socket stands (`rise.STOOD`).
     */
    STOOD: number;

    /*
     * The socket's rise's delay behind its forward travel (`rise.LAG`).
     */
    LAG: number;
  }
}

/*
 * The resolution a palm's reachable slide is found to, metres: a millimetre,
 * the hand's tolerance on its rest.
 */
const SLIDE_RESOLUTION: number = 0.001;

/*
 * The share of a two-bone chain's length past which its reach is softened: the
 * ratio ozz-animation's two-bone IK sample runs with (`soften_ = .97f`,
 * `samples/two_bone_ik/sample_two_bone_ik.cc` at 744eb9d99f60), the job
 * letting the chain fall behind its target from there so it never snaps flat
 * (`include/ozz/animation/runtime/ik_two_bone_job.h`, `soften`).
 */
const SOFTEN: number = 0.97;

/*
 * The share of a rise's release, at its end, over which each arm is handed
 * over from its fitted course to the hanging arm: the release's last 30%,
 * where the course's target has come to the hanging hand. Measured on the
 * office take: handed over at 30% or 50% of the release, no hand comes nearer
 * either thigh than before, with the smaller frame-to-frame steps at 30%;
 * handed over across the whole release, the hanging arm (held in the trunk's
 * frame while the trunk is still pitched) carries the hands 33-66 mm into the
 * thighs.
 */
const HANDOVER: number = 0.3;

/*
 * The joints a release hands over: the arms' and the digits'.
 */
const RELEASED: RegExp =
  /^(left|right)(UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little)/;

/*
 * The arm links, eased on their own joints' arcs (`blendHumanJoint`); the
 * digits are eased angle by angle, as the course plays them.
 */
const LINKED: RegExp = /(UpperArm|LowerArm|Hand)$/;

/*
 * A joint the hanging arm leaves unwritten.
 */
const REST: readonly [number, number, number] = [0, 0, 0];
