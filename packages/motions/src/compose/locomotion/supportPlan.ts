import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMoviePose,
} from "@automovie/interface";

import { prepareHumanArmSwing } from "../../posture/internal/HumanArmSwing";
import { prepareResolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { prepareSupportHelperGrip } from "./prepareSupportHelperGrip";
import { prepareSupportInterval } from "./prepareSupportInterval";
import { supportBalance } from "./supportBalance";
import { prepareSupportHeldSocket } from "./supportHeldSocket";
import { prepareSupportLimbSeed } from "./supportLimbSeed";
import { supportWindows } from "./supportWindows";
import { supportTrajectoryCarried } from "./supportTrajectory";
import { supportTrajectoryBearings } from "./supportTrajectory";
import { prepareSupportTrajectoryApply } from "./supportTrajectory";
import { prepareHumanFloorRestHeight } from "../../posture/internal/humanFloorRestHeight";
import { prepareSwingHumanArmTrajectory } from "../../posture/internal/HumanArmSwing";
import type { ISupportContactPlaced } from "./supportContact";
import type { SupportContactPlace } from "./supportContact";
import type { ISupportTrajectoryTrajectory } from "./supportTrajectory";
import type { ISupportTrajectoryLeg } from "./supportTrajectory";
import type { SupportTrajectoryWrite } from "./supportTrajectory";
import type { ISupportTrajectoryBearings } from "./supportTrajectory";
import type { PrepareSupportHeldFramesSocket } from "./prepareSupportHeldFrames";
import type { IAutoMovieSwivelSeed } from "@automovie/interface";
import type { HumanArmSwingAngles } from "../../posture/internal/HumanArmSwingAngles";
import type { IAutoMovieSkeletonPoseResolution } from "@automovie/interface";
import type { ISupportInterval } from "./ISupportInterval";
import type { SupportHelperFollow, SupportHelperRead } from "./SupportHelperFollow";

/*
 * Build the plan from solved keys.
 * Parameter context: The action's context.
 * Parameter keys: The solved keys in time order, the first the entry's.
 * Parameter duration: The sequence's seconds.
 * Parameter entry: The posture the body enters with.
 * Parameter trajectory: The staged route's requirements, if any. A key's `legs`
 * are the waypoint stretches of stepping feet over the interval before it; each
 * is carried by the root between that interval's keys, the foot turning from its
 * rotation at the key before to its rotation at the key after and the knee
 * keeping one trajectory of swivel between them (`prepareSupportLimbSeed`).
 * Returns: The plan, balanced on request.
 */
export function supportPlan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IParams>,
  keys: readonly ISupportPlanKey[],
  duration: number,
  entry: IAutoMovieMotionHumanPosture,
  trajectory: ISupportTrajectoryTrajectory | undefined,
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  // Each floor foot holds one sole socket through its window, which the
  // window declares and every interval of it turns the foot about.
  const socket: PrepareSupportHeldFramesSocket =
    prepareSupportHeldSocket(body)(keys);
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
  if (!reaches("leftHand")) yields.push("leftArm", "leftHand");
  if (!reaches("rightHand")) yields.push("rightArm", "rightHand");
  function reaches(part: "leftHand" | "rightHand"): boolean {
    return contacts.some(
      (contact: IAutoMovieMotionHumanContactWindow): boolean =>
        contact.part === part,
    );
  }
  const follow: SupportHelperFollow | undefined = prepareSupportHelperGrip(
    context,
    contacts,
    duration,
  );
  const floor: (
  posture: IAutoMovieMotionHumanPosture,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => number =
    prepareHumanFloorRestHeight(body);
  const intervalOf: ReturnType<typeof prepareSupportInterval> =
    prepareSupportInterval(body, socket, trajectory?.material, floor);
  // Each interval between a key and the next, the last key's own when alone.
  const spans: readonly ISpan[] = Array.from(
    { length: Math.max(1, keys.length - 1) },
    (_: unknown, i: number): ISpan => ({
      a: keys[i]!,
      b: keys[Math.min(i + 1, keys.length - 1)]!,
    }),
  );
  const intervals: ISupportInterval[] = spans.map(
    ({ a, b }: ISpan): ISupportInterval => intervalOf(a, b, a.place),
  );

  // A trajectory's level feet stay flat on their fixture at the keys and
  // through every interval that holds them at both ends.
  // Each stepping foot's stretch, carried by the root between its keys.
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const leftSeed: ReturnType<typeof prepareSupportLimbSeed> =
    prepareSupportLimbSeed(body, "leftLeg");
  const rightSeed: ReturnType<typeof prepareSupportLimbSeed> =
    prepareSupportLimbSeed(body, "rightLeg");
  const poses: readonly (IAutoMoviePose | undefined)[] = keys.map(
    (key, index) => key.legs.length > 0 || (keys[index + 1]?.legs.length ?? 0) > 0
      ? resolve(key.posture).pose
      : undefined,
  );
  const swung: SupportTrajectoryWrite[] = spans.map(
    ({ a, b }: ISpan, index: number): SupportTrajectoryWrite => {
      if (b.legs.length === 0) return prepareSupportTrajectoryApply(undefined);
      const from: IAutoMoviePose = poses[index]!;
      const to: IAutoMoviePose = poses[Math.min(index + 1, keys.length - 1)]!;
      const departed: IAutoMovieSkeletonPoseResolution.IReading =
        body.poseResolution.read(from);
      const arrived: IAutoMovieSkeletonPoseResolution.IReading =
        from === to ? departed : body.poseResolution.read(to);
      return prepareSupportTrajectoryApply(
        b.legs.map((leg: ISupportTrajectoryLeg): SupportTrajectoryWrite => {
          // The foot turns from the rotation its key before solved to the
          // one its key after solves, so the trajectory meets both keys and
          // keeps the swinging ankle where they keep it.
          const left: boolean = leg.side === "left";
          const foot: "leftFoot" | "rightFoot" = left
            ? "leftFoot"
            : "rightFoot";
          const write: SupportTrajectoryWrite = supportTrajectoryCarried(
            body,
            leg,
            a.posture.root,
            b.posture.root,
            [
              departed.bone(departed.index(foot)).worldRotation,
              arrived.bone(arrived.index(foot)).worldRotation,
            ],
          );
          // The swinging leg keeps one trajectory of knee between its keys
          // (`prepareSupportLimbSeed`), so no instant's own fit turns the knee
          // onto another bend.
          const seed: ((ratio: number) => IAutoMovieSwivelSeed) | undefined = (
            left ? leftSeed : rightSeed
          )(from, to);
          if (seed === undefined) return write;
          return (
            posture: IAutoMovieMotionHumanPosture,
            ratio: number,
          ): IAutoMovieMotionHumanPosture => {
            const written: IAutoMovieMotionHumanPosture = write(posture, ratio);
            const { leftLeg, rightLeg }: IAutoMovieMotionHumanPosture["limbs"] =
              written.limbs;
            if (left)
              return leftLeg === undefined
                ? written
                : {
                    ...written,
                    limbs: {
                      ...written.limbs,
                      leftLeg: { ...leftLeg, seed: seed(ratio) },
                    },
                  };
            return rightLeg === undefined
              ? written
              : {
                  ...written,
                  limbs: {
                    ...written.limbs,
                    rightLeg: { ...rightLeg, seed: seed(ratio) },
                  },
                };
          };
        }),
      );
    },
  );

  const flat: ISupportTrajectoryBearings | undefined = supportTrajectoryBearings(
    body,
    trajectory,
    keys,
  );
  const flatKeys: readonly SupportTrajectoryWrite[] = keys.map(
    (_: ISupportPlanKey, k: number): SupportTrajectoryWrite =>
      prepareSupportTrajectoryApply(flat?.keys[k]),
  );
  const flatIntervals: readonly SupportTrajectoryWrite[] = spans.map(
    (_: ISpan, i: number): SupportTrajectoryWrite =>
      prepareSupportTrajectoryApply(flat?.intervals[i]),
  );
  // A moving material still advances when the eased ratio rounds to an end.
  const material: boolean = trajectory?.material !== undefined;

  /*
   * Carry a support interval after the containing transfer has been selected.
   */
  function prepareInterval({ a, b }: ISpan, index: number): Interval {
    const span: number = b.time - a.time;
    const last: boolean = index + 1 >= spans.length;
    const { write }: ISupportInterval = intervals[index]!;
    const level: SupportTrajectoryWrite = flatIntervals[index]!;
    const swing: SupportTrajectoryWrite = swung[index]!;
    const opening: IAutoMovieMotionHumanPosture =
      index === 0 ? entry : flatKeys[index]!(a.posture, 0);
    // The last key is where the last interval arrives, never read as a key.
    const closing: IAutoMovieMotionHumanPosture = last
      ? b.posture
      : flatKeys[index + 1]!(b.posture, 0);
    return (
      t: number,
      followAt: SupportHelperRead | undefined,
      projection?: IAutoMovieMotionHumanPosture.Projection,
    ): IAutoMovieMotionHumanPosture => {
      const w: number = span > 0 ? share((t - a.time) / span) : 1;
      if (w === 0 && (!material || t === a.time)) return opening;
      // A key between two intervals is the key itself on both sides; the
      // last key, which no interval leaves, is where the last interval
      // arrives, so the trajectory ends on the posture it arrived with and the
      // display does not trade it for the key's own joints at its instant
      // (a near-straight arm's twist split one way by the interval's fit,
      // the other by the key's).
      if (w === 1 && !last && (!material || t === b.time)) return closing;

      const posed: IAutoMovieMotionHumanPosture = write(w, t, projection);
      const supported: IAutoMovieMotionHumanPosture = level(swing(posed, w), 0);
      return followAt?.(supported, t) ?? supported;
    };
  }

  /*
   * Carry a support interval, its hanging arms let out of the legs and trunk
   * the keys move under them (`prepareHumanArmSwing`).
   */
  function prepareTransfer(span: ISpan, index: number): Transfer {
    const interval: Interval = prepareInterval(span, index);
    // An arm hangs through an interval where neither of its keys lays its
    // hand on anything, though the hand may take a hold later (a wall run's
    // hands before the catch).
    const left: boolean = lays(span, "leftHand");
    const right: boolean = lays(span, "rightHand");
    const sides: AutoMovieHumanSide[] = [
      ...(left ? [] : (["left"] as const)),
      ...(right ? [] : (["right"] as const)),
    ];
    if (sides.length === 0)
      return (_channels, followAt) =>
        (t, projection) => interval(t, followAt, projection);
    const swing: ReturnType<typeof prepareHumanArmSwing> = prepareHumanArmSwing(
      body,
      sides,
    );
    const start: number = span.a.time;
    const end: number = keys[index + 1]?.time ?? duration;
    // The interval's hanging arms, cleared of the keys' legs and trunk once.
    const arms: ((t: number) => HumanArmSwingAngles) | undefined =
      follow === undefined && !material && start < end
        ? prepareSwingHumanArmTrajectory(
            body,
            start,
            end,
            (t: number): IAutoMovieMotionHumanPosture => interval(t, undefined),
            sides,
          )
        : undefined;
    return (channels, followAt): IAutoMovieMotionHumanActionPlan.Read => {
      const swings: boolean =
        channels === undefined ||
        channels.some(
          (channel: AutoMovieMotionHumanChannel): boolean =>
            (!left && channel === "leftArm") ||
            (!right && channel === "rightArm"),
        );
      return (t, projection): IAutoMovieMotionHumanPosture => {
        const carried: IAutoMovieMotionHumanPosture = interval(t, followAt, projection);
        return swings ? swing(carried, undefined, arms?.(t)) : carried;
      };
    };
  }
  const transfers: readonly Transfer[] = spans.map(prepareTransfer);
  const segment: ReturnType<
    typeof AutoMovieEngineKeyframeSearch.prepareSegment
  > = AutoMovieEngineKeyframeSearch.prepareSegment(
    keys.length,
    (index: number): number => keys[index]!.time,
    "next",
  );
  function preparePosture(
    channels?: readonly AutoMovieMotionHumanChannel[],
  ): IAutoMovieMotionHumanActionPlan.Read {
    const followAt: SupportHelperRead | undefined = follow?.(channels);
    const read: readonly IAutoMovieMotionHumanActionPlan.Read[] = transfers.map(
      (transfer) => transfer(channels, followAt),
    );
    return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
      const s: number = Math.min(duration, Math.max(0, t));
      return read[segment(s)]!(s, projection, evaluation);
    };
  }
  const unbalanced: IAutoMovieMotionHumanActionPlan = {
    end: duration,
    events: keys.slice(1).map(
      (k: ISupportPlanKey): IAutoMovieMotionEvent => ({
        name: k.name,
        ratio: k.time / duration,
      }),
    ),
    contacts,
    yields,
    posture: preparePosture(),
    preparePosture,
  };
  return supportBalance(context, unbalanced);
}

/*
 * Whether a hand lies on something at either of an interval's keys.
 */
function lays(
  { a, b }: ISpan,
  hand: IAutoMovieMotionHumanSupport.Part,
): boolean {
  return [a, b].some((key: ISupportPlanKey): boolean =>
    key.contacts.some(
      (contact: ISupportContactPlaced): boolean => contact.part === hand,
    ),
  );
}

/*
 * A support interval's two keys.
 */
interface ISpan {
  a: ISupportPlanKey;
  b: ISupportPlanKey;
}

/*
 * A support interval at a second.
 */
type Interval = (
  t: number,
  follow: SupportHelperRead | undefined,
  projection?: IAutoMovieMotionHumanPosture.Projection,
) => IAutoMovieMotionHumanPosture;

type Transfer = (
  channels: readonly AutoMovieMotionHumanChannel[] | undefined,
  follow: SupportHelperRead | undefined,
) => IAutoMovieMotionHumanActionPlan.Read;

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
  time: number;

  /*
   * Its event's name.
   */
  name: string;

  /*
   * The contacts it rests on.
   */
  contacts: readonly ISupportContactPlaced[];

  /*
   * The contact positions used to form this key's goals.
   */
  place: SupportContactPlace;

  /*
   * The waypoint stretches of the feet that step over the interval before it.
   */
  legs: readonly ISupportTrajectoryLeg[];
}
