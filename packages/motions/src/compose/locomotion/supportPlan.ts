import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMoviePose,
  IAutoMoviePoseResolution,
} from "@automovie/interface";

import { HumanArmSwing } from "../../posture/internal/HumanArmSwing";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { prepareSupportHelperGrip } from "./prepareSupportHelperGrip";
import { prepareSupportInterval } from "./prepareSupportInterval";
import { supportBalance } from "./supportBalance";
import { supportHeldSocket } from "./supportHeldSocket";
import { supportLimbSeed } from "./supportLimbSeed";
import { supportWindows } from "./supportWindows";
import { supportTrajectoryCarried } from "./supportTrajectory";
import { supportTrajectoryBearings } from "./supportTrajectory";
import { supportTrajectoryApply } from "./supportTrajectory";
import { humanFloorRestHeight } from "../../posture/internal/humanFloorRestHeight";
import { swingHumanArmTrajectory } from "../../posture/internal/HumanArmSwing";
import type { ISupportTrajectoryTrajectory } from "./supportTrajectory";
import type { ISupportTrajectoryLeg } from "./supportTrajectory";
import type { SupportTrajectoryWrite } from "./supportTrajectory";
import type { ISupportTrajectoryBearings } from "./supportTrajectory";
import type { SupportTrajectoryPlace } from "./supportTrajectory";
import type { PrepareSupportHeldFramesSocket } from "./prepareSupportHeldFrames";
import type { IAutoMovieSwivelSeed } from "@automovie/interface";
import type { HumanArmSwingAngles } from "../../posture/internal/HumanArmSwingAngles";
import type { IAutoMovieSkeletonPoseResolution } from "@automovie/interface";
import type { ISupportInterval } from "./ISupportInterval";
import type { SupportHelperFollow } from "./SupportHelperFollow";

/*
 * Build the plan from solved keys.
 * Parameter context: The action's context.
 * Parameter keys: The solved keys in time order, the first the entry's.
 * Parameter duration: The sequence's seconds.
 * Parameter entry: The posture the body enters with.
 * Parameter trajectory: The staged route's requirements, if any.
 * Parameter routes: The waypoint stretches of stepping feet, by the interval they
 * span; each is carried by the root between that interval's keys, the foot
 * turning from its rotation at the key before to its rotation at the key after
 * and the knee keeping one trajectory of swivel between them (`supportLimbSeed`).
 * Returns: The plan, balanced on request.
 */
export function supportPlan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IParams>,
  keys: readonly ISupportPlanKey[],
  duration: number,
  entry: IAutoMovieMotionHumanPosture,
  trajectory: ISupportTrajectoryTrajectory | undefined,
  routes: readonly (readonly ISupportTrajectoryLeg[] | undefined)[],
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  // Each floor foot holds one sole socket through its window, which the
  // window declares and every interval of it turns the foot about.
  const socket: PrepareSupportHeldFramesSocket = supportHeldSocket(
    body,
    keys,
  );
  const contacts: IAutoMovieMotionHumanActionPlan["contacts"] = supportWindows(
    context,
    keys,
    duration,
    trajectory?.observe,
    socket,
  );
  // Contact windows own the arm that reaches and the hand that holds; an
  // arm no window names hangs.
  const yields: AutoMovieMotionHumanChannelClaim[] = ["head"];
  const hanging: AutoMovieHumanSide[] = [];
  for (const side of ["left", "right"] as const)
    if (
      !contacts.some(
        (contact: IAutoMovieMotionHumanContactWindow): boolean =>
          contact.part === side + "Hand",
      )
    ) {
      hanging.push(side);
      yields.push(
        side === "left" ? "leftArm" : "rightArm",
        side === "left" ? "leftHand" : "rightHand",
      );
    }
  const follow: SupportHelperFollow | undefined = prepareSupportHelperGrip(
    context,
    contacts,
    duration,
  );
  const floor: (
  posture: IAutoMovieMotionHumanPosture,
  resolution?: IAutoMoviePoseResolution.ISource,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => number =
    humanFloorRestHeight(body);
  const intervals: ISupportInterval[] = [];
  for (let i: number = 0; i < Math.max(1, keys.length - 1); ++i)
    intervals.push(
      prepareSupportInterval(
        body,
        keys[i]!,
        keys[Math.min(i + 1, keys.length - 1)]!,
        keys[i]!.place,
        socket,
        trajectory?.material,
        floor,
      ),
    );

  // A trajectory's level feet stay flat on their fixture at the keys and
  // through every interval that holds them at both ends.
  // Each stepping foot's stretch, carried by the root between its keys.
  const swung: (SupportTrajectoryWrite[] | undefined)[] = routes.map(
    (
      legs: readonly ISupportTrajectoryLeg[] | undefined,
      index: number,
    ): SupportTrajectoryWrite[] | undefined =>
      legs?.map((leg: ISupportTrajectoryLeg): SupportTrajectoryWrite => {
          // The foot turns from the rotation its key before solved to the
          // one its key after solves, so the trajectory meets both keys and
          // keeps the swinging ankle where they keep it.
          const after: ISupportPlanKey =
            keys[Math.min(index + 1, keys.length - 1)]!;
          const before: IAutoMoviePose = resolveHumanPosture(
            body,
            keys[index]!.posture,
          ).pose;
          const later: IAutoMoviePose = resolveHumanPosture(
            body,
            after.posture,
          ).pose;
          const foot: SwungFoot = `${leg.side}Foot`;
          const departed: IAutoMovieSkeletonPoseResolution.IReading =
            body.poseResolution.read(before);
          const arrived: IAutoMovieSkeletonPoseResolution.IReading =
            body.poseResolution.read(later);
          const write: SupportTrajectoryWrite = supportTrajectoryCarried(
            body,
            leg,
            keys[index]!.posture.root,
            after.posture.root,
            [
              departed.bone(departed.index(foot)).worldRotation,
              arrived.bone(arrived.index(foot)).worldRotation,
            ],
          );
          // The swinging leg keeps one trajectory of knee between its keys
          // (`supportLimbSeed`), so no instant's own fit turns the knee
          // onto another bend.
          const limb: SwungLimb = `${leg.side}Leg`;
          const seed: ((share: number) => IAutoMovieSwivelSeed) | undefined = supportLimbSeed(
            body,
            limb,
            keys[index]!.posture,
            after.posture,
          );
          if (seed === undefined) return write;
          return (
            posture: IAutoMovieMotionHumanPosture,
            share: number,
          ): IAutoMovieMotionHumanPosture => {
            const written: IAutoMovieMotionHumanPosture = write(posture, share);
            const goal: IAutoMovieHumanLimbGoal | undefined =
              written.limbs[limb];
            return goal === undefined
              ? written
              : {
                  ...written,
                  limbs: {
                    ...written.limbs,
                    [limb]: { ...goal, seed: seed(share) },
                  },
                };
          };
        }),
  );

  const flat: ISupportTrajectoryBearings | undefined = supportTrajectoryBearings(
    body,
    trajectory,
    keys,
  );

  // An arm hangs through an interval where neither of its keys lays its
  // hand on anything, though the hand may take a hold later (a wall run's
  // hands before the catch).
  const free: AutoMovieHumanSide[][] = intervals.map(
    (_: ISupportInterval, index: number): AutoMovieHumanSide[] =>
      (["left", "right"] as const).filter((side: AutoMovieHumanSide): boolean =>
        [keys[index]!, keys[Math.min(index + 1, keys.length - 1)]!].every(
          (key: ISupportPlanKey): boolean =>
            !key.contacts.some(
              (contact: IAutoMovieMotionHumanSupport.IContact): boolean =>
                contact.part === `${side}Hand`,
            ),
        ),
      ),
  );

  /*
   * Carry a support interval, its hanging arms let out of the legs and trunk
   * the keys move under them (`HumanArmSwing`).
   */
  function transfer(
    index: number,
    seconds: number,
    channels?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[1],
    resolution?: IAutoMoviePoseResolution.ISource,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): IAutoMovieMotionHumanPosture {
    const carried: IAutoMovieMotionHumanPosture = interval(
      index,
      seconds,
      channels,
      resolution,
      projection,
    );
    const sides: AutoMovieHumanSide[] = free[index] ?? hanging;
    return sides.length === 0 ||
      (channels !== undefined &&
        !sides.some((side: AutoMovieHumanSide): boolean =>
          channels.includes(`${side}Arm`),
        ))
      ? carried
      : HumanArmSwing(
          body,
          carried,
          sides,
          resolution,
          projection,
          undefined,
          undefined,
          armTrajectory[index]?.(seconds),
        );
  }

  /*
   * Carry a support interval after the containing transfer has been selected.
   */
  function interval(
    index: number,
    seconds: number,
    channels?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[1],
    resolution?: IAutoMoviePoseResolution.ISource,
    projection?: IAutoMovieMotionHumanPosture.Projection,
  ): IAutoMovieMotionHumanPosture {
    const a: ISupportPlanKey = keys[index]!;
    const b: ISupportPlanKey = keys[Math.min(index + 1, keys.length - 1)]!;
    const span: number = b.seconds - a.seconds;
    const w: number =
      span > 0
        ? AutoMovieEngineMotionSampling.minimumJerkShare(
            (seconds - a.seconds) / span,
          )
        : 1;
    // A moving material still advances when the eased share rounds to an end.
    const material: boolean = trajectory?.material !== undefined;
    if (w === 0 && (!material || seconds === a.seconds))
      return index === 0
        ? entry
        : supportTrajectoryApply(flat?.keys[index], a.posture, 0);
    // A key between two intervals is the key itself on both sides; the
    // last key, which no interval leaves, is where the last interval
    // arrives, so the trajectory ends on the posture it arrived with and the
    // display does not trade it for the key's own joints at its instant
    // (a near-straight arm's twist split one way by the interval's fit,
    // the other by the key's).
    if (
      w === 1 &&
      index + 1 < intervals.length &&
      (!material || seconds === b.seconds)
    )
      return supportTrajectoryApply(
        flat?.keys[Math.min(index + 1, keys.length - 1)],
        b.posture,
        0,
      );

    const posed: IAutoMovieMotionHumanPosture = intervals[index]!.write(
      w,
      seconds,
      resolution,
      projection,
    );
    const supported: IAutoMovieMotionHumanPosture = supportTrajectoryApply(
      flat?.intervals[index],
      supportTrajectoryApply(swung[index], posed, w),
      0,
    );
    return follow?.(supported, seconds, channels) ?? supported;
  }
  // Each interval's hanging arms, cleared of the keys' legs and trunk once.
  const armTrajectory: readonly (
    | ((seconds: number) => HumanArmSwingAngles)
    | undefined
  )[] = free.map(
    (
      sides: AutoMovieHumanSide[],
      index: number,
    ): ((seconds: number) => HumanArmSwingAngles) | undefined => {
      const from: number = keys[index]!.seconds;
      const to: number = keys[index + 1]?.seconds ?? duration;
      return follow === undefined &&
        trajectory?.material === undefined &&
        sides.length !== 0 &&
        from < to
        ? swingHumanArmTrajectory(
            body,
            from,
            to,
            (second: number): IAutoMovieMotionHumanPosture =>
              interval(index, second),
            sides,
          )
        : undefined;
    },
  );
  const unbalanced: IAutoMovieMotionHumanActionPlan = {
    duration,
    events: keys.slice(1).map(
      (k: ISupportPlanKey): IOfUnbalancedResult => ({
        name: k.name,
        share: k.seconds / duration,
      }),
    ),
    contacts,
    yields,
    posture: (
      t: number,
      _channels?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[1],
      resolution?: IAutoMoviePoseResolution.ISource,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      const s: number = Math.min(duration, Math.max(0, t));
      let k: number = 0;
      let hi: number = keys.length - 2;
      while (k < hi) {
        const mid: number = Math.ceil((k + hi) / 2);
        if (keys[mid]!.seconds <= s) k = mid;
        else hi = mid - 1;
      }
      return transfer(k, s, _channels, resolution, projection);
    },
  };
  return supportBalance(context, unbalanced);
}

/*
 * The support sequence's plan from its solved keys: the contact windows, the
 * overlay channels, the carried interval between every two keys, a staged
 * trajectory's foot writers, the balance request and the prepared playback.
 * `support.plan` solves the keys; this module owns everything after them.
 */

/*
 * A key posture of the plan.
 */
export interface ISupportPlanKey {
  /*
   * The posture, by joint angles alone.
   */
  posture: IAutoMovieMotionHumanPosture;

  /*
   * When it is reached, seconds since the action's start.
   */
  seconds: number;

  /*
   * Its event's name.
   */
  name: string;

  /*
   * The contacts it rests on.
   */
  contacts: readonly IAutoMovieMotionHumanSupport.IContact[];

  /*
   * The contact positions used to form this key's goals.
   */
  place: SupportTrajectoryPlace;
}

interface IOfUnbalancedResult { name: string; share: number }

/*
 * A leg a step swings.
 */
type SwungLimb = "leftLeg" | "rightLeg";

/*
 * The foot of a leg a step swings.
 */
type SwungFoot = "leftFoot" | "rightFoot";
