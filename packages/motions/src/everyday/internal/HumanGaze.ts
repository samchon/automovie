import {
  AutoMovieEngineDefaultHumanoidRom,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieJointConstraint,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanGaze,
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { HumanGazeLayer } from "./HumanGazeLayer";
import { blendGazeJoint } from "./blendGazeJoint";
import { readHumanGazeBones } from "./readHumanGazeBones";

/*
 * Gaze as a goal: the eyes' lines brought onto a target, with the eyes, the
 * head and neck and the trunk recruited in that order as the target lies
 * farther from where the body faces.
 *
 * Gaze shifts recruit the eyes first and the head only beyond a threshold:
 * Freedman (2008, Exp Brain Res 190:369) reviews head-unrestrained gaze shifts
 * in which the head contributes little below about 15 to 20 degrees and an
 * increasing share beyond; Hollands, Ziavra and Bronstein (2004, Exp Brain Res
 * 154:261) find that large turns recruit the eyes, head, trunk and feet in that
 * order. The split here keeps the final eye-in-head eccentricity at most `EYES`
 * (15 degrees) on each axis, gives the head and neck the remainder up to `HEAD`
 * (comfortable cervical share, the yaw after Bennett et al. 2002 and the pitch
 * provisional: 60 degrees of yaw, 40 down and 30 up, inside
 * `AutoMovieEngineDefaultHumanoidRom`), and, when the trunk may join, gives the chest and
 * lumbar spine the yaw beyond that up to `TRUNK` (40 degrees, provisional,
 * inside their combined twist range), 60 % to the chest and 40 % to the spine.
 * What none of these can hold stays on the eyes, clamped to their range, so a
 * gaze too far behind the body is visibly short; turning the feet is the `look`
 * action's step-turn.
 *
 * The head and neck angles come from the engine's `AutoMovieEngineKinematics.gazeChainJoints`, which
 * splits one aim over the neck and the head inside their ranges; the eyes are
 * then solved exactly: each eye's direction to the target is read in its head's
 * frame by forward kinematics of the trunk and head, and turned into the eye's
 * twist (yaw) and flexion (pitch), which compose as twist then flexion in the
 * default joint basis (`jointToQuaternion`), so the eye's forward meets the
 * target exactly within the eye's range.
 *
 * Timing: the eyes move on the saccadic main sequence, duration `2.2 A + 21`
 * milliseconds for an amplitude of `A` degrees (Bahill, Clark and Stark 1975,
 * Math Biosci 24:191; Carpenter 1988), and the head and trunk on a minimum-jerk
 * profile of `0.15 + 0.004 A` seconds (provisional: head movements are slower
 * than saccades and lengthen with amplitude, Zangemeister and Stark 1981; the
 * coefficients are unmeasured). Because the eyes are re-solved against the
 * moving head on every frame, they hold the target while the head catches up,
 * as the vestibulo-ocular reflex does, and a moving target is pursued.
 */
export namespace HumanGaze {
  /*
   * Final eye-in-head eccentricity before the head joins, degrees (Freedman
   * 2008).
   */
  export const EYES: number = 15;

  /*
   * The head and neck's comfortable share, degrees: a yaw of 60, between the 54
   * and 68 degrees of cervical rotation measured in crossing a street and
   * reversing a car (Bennett, Schenk and Simmons 2002, J Spinal Disord Tech
   * 15:307; Bible et al. 2010, J Spinal Disord Tech 23:15, 13 to 57 degrees
   * over daily tasks); the 40 down and 30 up have no measured source
   * (provisional).
   */
  export const HEAD: Readonly<IHEADItem> = {
    yaw: 60,
    down: 40,
    up: 30,
  };

  /*
   * The trunk's share of yaw, degrees (provisional).
   */
  export const TRUNK: number = 40;
  /*
   * Split a gaze direction over the eyes, the head and the trunk.
   * Parameter yaw: Direction from the trunk's facing, degrees, positive to the
   * performer's left.
   * Parameter pitch: Direction from level, degrees, positive down.
   * Parameter recruit: Which segments may join; `auto` is `trunk`.
   * Parameter shares: The eyes' eccentricity before the head joins, the
   * head's yaw, down and up shares and the trunk's yaw share, degrees;
   * `SHARES` when absent.
   * Returns: The split.
   */
  export function split(
    yaw: number,
    pitch: number,
    recruit: IAutoMovieMotionHumanGaze.Recruit = "auto",
    shares: IShares = SHARES,
  ): IAutoMovieMotionHumanGaze.ISplit {
    if (recruit === "eyes")
      return { eyes: { yaw, pitch }, head: { yaw: 0, pitch: 0 }, trunk: 0 };
    const [eyeYaw, headYaw]: [number, number] = splitShare(
      yaw,
      shares.eyes,
      shares.head,
      shares.head,
    );
    const headPitch: number = splitShare(
      pitch,
      shares.eyes,
      shares.down,
      shares.up,
    )[1];
    const beyond: number = yaw - eyeYaw - headYaw;
    const trunk: number =
      recruit === "head"
        ? 0
        : Math.sign(beyond) * Math.min(Math.abs(beyond), shares.trunk);
    return {
      eyes: { yaw: yaw - headYaw - trunk, pitch: pitch - headPitch },
      head: { yaw: headYaw, pitch: headPitch },
      trunk,
    };
  }

  /*
   * Seconds of a saccade of an amplitude (the main sequence, Bahill et al.
   * 1975).
   * Parameter amplitude: Degrees.
   * Parameter timing: The main sequence; `TIMING` when absent.
   * Returns: Seconds.
   */
  export function saccade(
    amplitude: number,
    timing: ITiming = TIMING,
  ): number {
    return timing.saccadeBase + timing.saccadeRate * Math.abs(amplitude);
  }

  /*
   * Seconds of a head or trunk turn of an amplitude (provisional).
   * Parameter amplitude: Degrees.
   * Parameter timing: The turn law; `TIMING` when absent.
   * Returns: Seconds.
   */
  export function turn(amplitude: number, timing: ITiming = TIMING): number {
    return timing.turnBase + timing.turnRate * Math.abs(amplitude);
  }

  /*
   * The direction of a world point from the eyes' midpoint, as yaw and pitch
   * about the posture's hips frame.
   * Parameter body: The body.
   * Parameter posture: The posture, without gaze.
   * Parameter point: The world point.
   * Parameter resolution: Optional exact FK reader or lazy supplier borrowed from
   * this synchronous evaluation.
   * Returns: Yaw (positive left) and pitch (positive down), degrees.
   */
  export function direction(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    point: IAutoMovieVector3,
    resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
  ): IAutoMovieMotionHumanGaze.IDirectionResult {
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      readHumanGazeBones(body, posture, "direction", undefined, resolution);
    const eyes: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
      AutoMovieEngineVector3.add(
        bones.get("leftEye")!.worldPosition,
        bones.get("rightEye")!.worldPosition,
      ),
      0.5,
    );
    const hips: IAutoMovieQuaternion = bones.get("hips")!.worldRotation;
    const local: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.inverse(hips),
      AutoMovieEngineVector3.subtract(point, eyes),
    );
    return {
      yaw: (Math.atan2(local.x, local.z) * 180) / Math.PI,
      pitch:
        (Math.atan2(-local.y, Math.hypot(local.x, local.z)) * 180) / Math.PI,
    };
  }

  /*
   * The posture with its gaze on a point: trunk and head blended toward their
   * shares by `weights`, then each eye solved exactly against the head it rides
   * and blended by its own weight.
   * Parameter body: The body.
   * Parameter posture: The posture without gaze.
   * Parameter point: The world point.
   * Parameter recruit: Which segments may join.
   * Parameter weights: How far each part has moved toward its share, each in [0,
   * 1].
   * Parameter resolution: Optional exact workspace borrowed only within this
   * synchronous gaze evaluation.
   * Parameter towards: Direction already computed from these exact body, posture
   * and point inputs; computed here when absent.
   * Parameter shares: The split's eye and head shares (`split`); `EYES` and
   * `HEAD.yaw` when absent.
   * Returns: The posture with the trunk, neck, head and eyes set; limb goals
   * unchanged.
   */
  export function aim(
    body: IAutoMovieMotionHumanBody,
    posture: IAutoMovieMotionHumanPosture,
    point: IAutoMovieVector3,
    recruit: IAutoMovieMotionHumanGaze.Recruit,
    weights: IAutoMovieMotionHumanGaze.IAimWeights,
    resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
    towards?: IAimTowards,
    shares: IShares = SHARES,
  ): IAutoMovieMotionHumanPosture {
    const read: ReturnType<typeof prepareHumanPoseResolution> =
      prepareHumanPoseResolution(resolution);
    const facingTarget: IAimFacingTarget =
      towards ?? direction(body, posture, point, read);
    const parts: IAutoMovieMotionHumanGaze.ISplit = split(
      facingTarget.yaw,
      facingTarget.pitch,
      recruit,
      shares,
    );
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };

    // Trunk: twist added to whatever the action holds, in the chest's and the
    // lumbar spine's shares.
    addGazeTwist(
      joints,
      "chest",
      shares.thoracic * parts.trunk * weights.trunk,
    );
    addGazeTwist(joints, "spine", shares.lumbar * parts.trunk * weights.trunk);

    // Head and neck: the engine's range-aware split of one aim. The split
    // turns the head from where the neck and the head hold it at zero
    // angles, and a body's head at zero need not face where its pelvis
    // does (a carried head is pitched at rest and its standing posture
    // levels it). So the aim is given less what the head faces at zero, and
    // the head ends on its share of the target whatever the body's rest.
    const zeroed: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      readHumanGazeBones(
        body,
        posture,
        "head",
        {
          ...joints,
          neck: [0, 0, 0],
          head: [0, 0, 0],
        },
        read,
      );

    // Read the cervical share in the frame the head has at zero angles.
    const headFrame: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      AutoMovieEngineQuaternion.multiply(
        AutoMovieEngineQuaternion.inverse(zeroed.get("hips")!.worldRotation),
        zeroed.get("head")!.worldRotation,
      ),
    );
    const headPitch: number = (parts.head.pitch * Math.PI) / 180;
    const headYaw: number = (parts.head.yaw * Math.PI) / 180;
    const cosine: number = Math.cos(headPitch);
    const facing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(headFrame, {
      x: cosine * Math.sin(headYaw),
      y: -Math.sin(headPitch),
      z: cosine * Math.cos(headYaw),
    });
    const chain: IAutoMovieJointPose[] = AutoMovieEngineKinematics.prepareGazeChainJoints(body.skeleton)(
      (Math.atan2(-facing.y, Math.hypot(facing.x, facing.z)) * 180) / Math.PI,
      (Math.atan2(facing.x, facing.z) * 180) / Math.PI,
    );
    let neck: IAutoMovieJointPose | undefined;
    let head: IAutoMovieJointPose | undefined;
    for (const joint of chain) {
      if (joint.bone === "neck" && neck === undefined) neck = joint;
      if (joint.bone === "head" && head === undefined) head = joint;
    }
    blendGazeJoint(
      joints,
      "neck",
      neck?.flexion ?? 0,
      0,
      neck?.twist ?? 0,
      weights.head,
    );
    blendGazeJoint(
      joints,
      "head",
      head!.flexion ?? 0,
      0,
      head!.twist ?? 0,
      weights.head,
    );

    // Eyes: each solved exactly in its head's frame, clamped to its range in
    // the range table (`AutoMovieEngineDefaultHumanoidRom`: its twist is the yaw, its
    // flexion the pitch).
    const bones: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> =
      readHumanGazeBones(body, posture, "eyes", joints, read);
    const headRotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
      bones.get("head")!.worldRotation,
    );
    for (const eye of ["leftEye", "rightEye"] as const) {
      const d: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
        AutoMovieEngineQuaternion.rotateVector(
          headRotation,
          AutoMovieEngineVector3.subtract(point, bones.get(eye)!.worldPosition),
        ),
      );
      const range: IAutoMovieJointConstraint = AutoMovieEngineDefaultHumanoidRom[eye]!;
      // A target behind the eye is sought on the side the gaze turns to,
      // so one crossing straight behind does not swing the eye between its
      // limits.
      let toward: number = (Math.atan2(d.x, d.z) * 180) / Math.PI;
      if (Math.abs(toward) > 90 && toward * facingTarget.yaw < 0)
        toward -= 360 * Math.sign(toward);
      const yaw: number = Math.max(
        range.twist!.min,
        Math.min(range.twist!.max, toward),
      );
      const pitch: number = Math.max(
        range.flexion!.min,
        Math.min(
          range.flexion!.max,
          (Math.asin(Math.max(-1, Math.min(1, -d.y))) * 180) / Math.PI,
        ),
      );
      blendGazeJoint(joints, eye, pitch, 0, yaw, weights.eyes);
    }
    return { ...posture, joints };
  }

  /*
   * A gaze layer: from `from` the eyes, head and trunk turn toward the target
   * on their own timings and track it; from `to` they return. A request that
   * begins while an earlier one still holds the gaze turns the parts on from
   * where that one has them, so the gaze moves from target to target without
   * passing through rest.
   * Parameter requests: The gazes, in time order; each one's `from` after the
   * previous one's `from`.
   * Parameter name: The layer's name; `gaze` when absent.
   * Returns: The layer.
   */
  export function layer(
    requests: readonly IAutoMovieMotionHumanGaze.ILayer[],
    name: string = "gaze",
  ): IAutoMovieMotionHumanLayer {
    return HumanGazeLayer(requests, name);
  }

  /*
   * A gaze split's shares: the eyes' eccentricity before the head joins, the
   * head and neck's comfortable yaw, flexion and extension, the trunk's yaw,
   * and how the chest and the lumbar spine divide the trunk's yaw.
   */
  export interface IShares {
    /*
     * The eyes' share, degrees (`EYES` in `SHARES`).
     */
    eyes: number;

    /*
     * The head and neck's yaw share, degrees (`HEAD.yaw` in `SHARES`).
     */
    head: number;

    /*
     * The head and neck's share looking down, degrees (`HEAD.down`).
     */
    down: number;

    /*
     * The head and neck's share looking up, degrees (`HEAD.up`).
     */
    up: number;

    /*
     * The trunk's yaw share, degrees (`TRUNK`).
     */
    trunk: number;

    /*
     * The chest's share of the trunk's yaw (0.6).
     */
    thoracic: number;

    /*
     * The lumbar spine's share of the trunk's yaw (0.4).
     */
    lumbar: number;
  }

  /*
   * A gaze shift's timing: the saccade's main sequence and the head and trunk
   * turn time, each an intercept in seconds and a rate in seconds per degree.
   */
  export interface ITiming {
    /*
     * The saccade's intercept, seconds (0.021).
     */
    saccadeBase: number;

    /*
     * The saccade's rate, seconds per degree (0.0022).
     */
    saccadeRate: number;

    /*
     * A head or trunk turn's intercept, seconds (0.15).
     */
    turnBase: number;

    /*
     * A head or trunk turn's rate, seconds per degree (0.004).
     */
    turnRate: number;
  }

  /*
   * The shares this helper's own constants give, for readers that do not read
   * the defaults table.
   */
  export const SHARES: Readonly<IShares> = {
    eyes: EYES,
    head: HEAD.yaw,
    down: HEAD.down,
    up: HEAD.up,
    trunk: TRUNK,
    thoracic: 0.6,
    lumbar: 0.4,
  };

  /*
   * The timing of the main sequence and the provisional turn law, for readers
   * that do not read the defaults table.
   */
  export const TIMING: Readonly<ITiming> = {
    saccadeBase: 0.021,
    saccadeRate: 0.0022,
    turnBase: 0.15,
    turnRate: 0.004,
  };
}

/*
 * The record of `IAimFacingTarget`'s site.
 */
type IAimFacingTarget = { yaw: number; pitch: number };

/*
 * The record of `IAimTowards`'s site.
 */
type IAimTowards = { yaw: number; pitch: number };

/*
 * The record of `IHEADItem`'s site.
 */
type IHEADItem = { yaw: number; down: number; up: number };

/*
 * One gaze axis split: the first part's share up to `first` either way, then
 * the next part's up to its limit on that side.
 */
function splitShare(
  total: number,
  first: number,
  limitPositive: number,
  limitNegative: number,
): [number, number] {
  const lead: number = Math.sign(total) * Math.min(Math.abs(total), first);
  const rest: number = total - lead;
  const next: number =
    rest >= 0 ? Math.min(rest, limitPositive) : Math.max(rest, -limitNegative);
  return [lead, next];
}

/*
 * Add an axial twist to one joint, keeping its other two angles.
 */
function addGazeTwist(
  joints: IAutoMovieMotionHumanPosture["joints"],
  bone: AutoMovieHumanoidBone,
  twist: number,
): void {
  const base: readonly [number, number, number] = joints[bone] ?? ZERO;
  joints[bone] = [base[0], base[1], base[2] + twist];
}

/*
 * The angles of a bone the record holds none for.
 */
const ZERO: readonly [number, number, number] = [0, 0, 0];
