import {
  AutoMovieCoreKeyframeSearch,
  AutoMovieCoreMotionSampling,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannel,
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMoviePose,
  IAutoMovieResult,
  IAutoMovieSkeletonPoseResolution,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import type { HumanArmSwingAngles } from "../arm-trajectory/swing/HumanArmSwingAngles";
import { prepareHumanArmSwing } from "../arm-trajectory/swing/prepareHumanArmSwing";
import { prepareSwingHumanArmTrajectory } from "../arm-trajectory/swing/prepareSwingHumanArmTrajectory";
import type { prepareBodyFloorShapes } from "../body-fit/prepareBodyFloorShapes";
import { prepareResolveHumanPosture } from "../body-kinematics/prepareResolveHumanPosture";
import { prepareHumanFloorRestHeight } from "../floor-support/prepareHumanFloorRestHeight";
import { withContactWarnings } from "../partner-contact/withContactWarnings";
import { prepareSupportStationInterval } from "../stationing/prepareSupportStationInterval";
import type { ISupportPlanKey } from "../support-contacts/ISupportPlanKey";
import type { ISupportTrajectoryTrajectory } from "../support-contacts/ISupportTrajectoryTrajectory";
import { prepareSupportHeldSocket } from "../support-contacts/prepareSupportHeldSocket";
import { prepareSupportInterval } from "../support-contacts/prepareSupportInterval";
import { supportTrajectoryBearings } from "../support-contacts/supportTrajectoryBearings";
import { supportWindows } from "../support-contacts/supportWindows";
import type { ISupportInterval } from "./ISupportInterval";
import type { ISupportPlanSpan as ISpan } from "./ISupportPlanSpan";
import type { ISupportTrajectoryBearings } from "./ISupportTrajectoryBearings";
import type { ISupportTrajectoryLeg } from "./ISupportTrajectoryLeg";
import type { PrepareSupportHeldFramesSocket } from "./PrepareSupportHeldFramesSocket";
import type { SupportHelperFollow } from "./SupportHelperFollow";
import type { SupportHelperRead } from "./SupportHelperRead";
import type { SupportPlanInterval as Interval } from "./SupportPlanInterval";
import type { SupportPlanTransfer as Transfer } from "./SupportPlanTransfer";
import type { SupportTrajectoryWrite } from "./SupportTrajectoryWrite";
import { prepareSupportHelperGrip } from "./prepareSupportHelperGrip";
import { prepareSupportLimbSeed } from "./prepareSupportLimbSeed";
import { prepareSupportTrajectoryApply } from "./prepareSupportTrajectoryApply";
import { supportBalance } from "./supportBalance";
import { supportPlanLays as lays } from "./supportPlanLays";
import { supportTrajectoryCarried } from "./supportTrajectoryCarried";

/**
 * Build the plan from solved keys.
 * @param context The action's context.
 * @param requested The solved keys in time order, the first the entry's.
 * @param end The sequence's seconds.
 * @param entry The posture the body enters with.
 * @param trajectory The staged route's requirements, if any. A key's `legs`
 * are the waypoint stretches of stepping feet over the interval before it; each
 * is carried by the root between that interval's keys, the foot turning from its
 * rotation at the key before to its rotation at the key after and the knee
 * keeping one trajectory of swivel between them (`prepareSupportLimbSeed`).
 * @param bodyShapes Floor geometry already prepared by the key solver.
 * @returns The plan through the last complete interval, balanced on request.
 */
export function supportPlan(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSupport.IParams>,
  requested: readonly ISupportPlanKey[],
  end: number,
  entry: IAutoMovieMotionHumanPosture,
  trajectory: ISupportTrajectoryTrajectory | undefined,
  bodyShapes?: ReturnType<typeof prepareBodyFloorShapes>,
): IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, IAutoMovieMotionHumanActionPlan | null> {
  const body: IAutoMovieMotionHumanBody = context.body;
  const { share }: AutoMovieCoreMotionSampling.IMinimumJerk =
    AutoMovieCoreMotionSampling.prepareMinimumJerk();
  // Each floor foot holds one sole socket through its window, which the
  // window declares and every interval of it turns the foot about.
  const socket: PrepareSupportHeldFramesSocket =
    prepareSupportHeldSocket(body)(requested);
  const floor: ReturnType<typeof prepareHumanFloorRestHeight> = prepareHumanFloorRestHeight(
    body,
  );
  const intervalOf: ReturnType<typeof prepareSupportInterval> =
    prepareSupportInterval(
      body,
      socket,
      trajectory?.material,
      floor,
      trajectory?.fixedStation === undefined
        ? undefined
        : prepareSupportStationInterval(body, {
            offset: context.offset,
            fixed: trajectory.fixedStation,
            ...(trajectory.stationClearance === undefined
              ? {}
              : { clearance: trajectory.stationClearance }),
          }),
      requested,
      bodyShapes,
    );
  // Publish windows only for intervals that can hold their material points.
  const spans: ISpan[] = [];
  const intervals: ISupportInterval[] = [];
  const warnings: IAutoMovieMotionError[] = [];
  let failure: IAutoMovieResult.IFailure<null, IAutoMovieMotionError> | undefined;
  for (let i: number = 0; i < Math.max(1, requested.length - 1); ++i) {
    const a: ISupportPlanKey = requested[i]!;
    const b: ISupportPlanKey = requested[Math.min(
      i + 1,
      requested.length - 1,
    )]!;
    const interval: ReturnType<typeof intervalOf> = intervalOf(a, b, a.place);
    warnings.push(...(interval.warnings ?? []));
    if (!interval.success) {
      failure = interval;
      break;
    }
    spans.push({ a, b });
    intervals.push(interval.value);
  }
  const notices: Pick<ReturnType<typeof supportPlan>, "warnings"> =
    warnings.length === 0 ? {} : { warnings };
  const keys: readonly ISupportPlanKey[] =
    failure === undefined
      ? requested
      : requested.slice(0, intervals.length + 1);
  const duration: number = failure === undefined
    ? end
    : keys[keys.length - 1]!.time;
  if (failure !== undefined && (intervals.length === 0 || duration <= 0))
    return { ...failure, ...notices };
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
  const helper: ReturnType<typeof prepareSupportHelperGrip> = prepareSupportHelperGrip(
    context,
    contacts,
    duration,
  );

  if (!helper.success)
    return {
      ...helper,
      warnings: [...warnings, ...(helper.warnings ?? [])],
      errors: [...(failure?.errors ?? []), ...helper.errors],
    };
  const follow: SupportHelperFollow | undefined = helper.value;

  // A trajectory's level feet stay flat on their fixture at the keys and
  // through every interval that holds them at both ends.
  // Each stepping foot's stretch, carried by the root between its keys.
  const legs: Set<AutoMovieHumanSide> = new Set();
  for (const span of spans) for (const leg of span.b.legs) legs.add(leg.side);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> | undefined =
    legs.size === 0 ? undefined : prepareResolveHumanPosture(body);
  const leftSeed: ReturnType<typeof prepareSupportLimbSeed> | undefined =
    legs.has("left") ? prepareSupportLimbSeed(body, "leftLeg") : undefined;
  const rightSeed: ReturnType<typeof prepareSupportLimbSeed> | undefined =
    legs.has("right") ? prepareSupportLimbSeed(body, "rightLeg") : undefined;
  const poses: readonly (IAutoMoviePose | undefined)[] = resolve === undefined
    ? []
    : keys.map((key, index) =>
        key.legs.length > 0 || (keys[index + 1]?.legs.length ?? 0) > 0
          ? resolve(key.posture).pose
          : undefined,
      );
  // Adjacent waypoint stretches share the same endpoint skeleton reading.
  const readings: readonly (IAutoMovieSkeletonPoseResolution.IReading | undefined)[] =
    poses.map((pose: IAutoMoviePose | undefined) =>
      pose === undefined ? undefined : body.poseResolution.read(pose),
    );
  const swung: SupportTrajectoryWrite[] = legs.size === 0 ? [] : spans.map(
    ({ a, b }: ISpan, index: number): SupportTrajectoryWrite => {
      if (b.legs.length === 0) return prepareSupportTrajectoryApply(undefined);
      const from: IAutoMoviePose = poses[index]!;
      const to: IAutoMoviePose = poses[Math.min(index + 1, keys.length - 1)]!;
      const departed: IAutoMovieSkeletonPoseResolution.IReading =
        readings[index]!;
      const arrived: IAutoMovieSkeletonPoseResolution.IReading =
        readings[Math.min(index + 1, keys.length - 1)]!;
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
            left ? leftSeed! : rightSeed!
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
  const flatKeys: readonly SupportTrajectoryWrite[] = flat === undefined
    ? []
    : keys.map((_: ISupportPlanKey, k: number): SupportTrajectoryWrite =>
        prepareSupportTrajectoryApply(flat?.keys[k]),
      );
  const flatIntervals: readonly SupportTrajectoryWrite[] = flat === undefined
    ? []
    : spans.map((_: ISpan, i: number): SupportTrajectoryWrite =>
        prepareSupportTrajectoryApply(flat?.intervals[i]),
      );
  // A moving material still advances when the eased ratio rounds to an end.
  const material: boolean = trajectory?.material !== undefined;

  /**
   * Carry a support interval after the containing transfer has been selected.
   */
  function prepareInterval({ a, b }: ISpan, index: number): Interval {
    const span: number = b.time - a.time;
    const last: boolean = index + 1 >= spans.length;
    const { write }: ISupportInterval = intervals[index]!;
    const level: SupportTrajectoryWrite | undefined = flatIntervals[index];
    const swing: SupportTrajectoryWrite | undefined = swung[index];
    const opening: IAutoMovieMotionHumanPosture =
      index === 0 ? entry : (flatKeys[index]?.(a.posture, 0) ?? a.posture);
    // The last key is where the last interval arrives, never read as a key.
    const closing: IAutoMovieMotionHumanPosture = last
      ? b.posture
      : (flatKeys[index + 1]?.(b.posture, 0) ?? b.posture);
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
      const moving: IAutoMovieMotionHumanPosture = swing?.(posed, w) ?? posed;
      const supported: IAutoMovieMotionHumanPosture = level?.(moving, 0) ??
        moving;
      return followAt?.(supported, t) ?? supported;
    };
  }

  /**
   * Carry a support interval, its hanging arms let out of the legs and trunk
   * the keys move under them (`prepareHumanArmSwing`).
   */
  function prepareTransfer(span: ISpan, index: number): Transfer {
    const interval: Interval = prepareInterval(span, index);
    // A second arm projection would change the curve after its clearance
    // check. The direct joint reader already carries the cleared shoulders.
    if (intervals[index]!.write.swept)
      return (_channels, followAt) =>
        (t, projection) => interval(t, followAt, projection);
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
    // A fixed hold has one interior and possibly distinct entry/exit poses.
    // Prepare their clearance directly instead of sampling a constant curve.
    const held: boolean = follow === undefined && trajectory === undefined &&
      span.a.posture === span.b.posture && span.b.legs.length === 0 && start < end;
    // The interval's hanging arms, cleared of the keys' legs and trunk once.
    const arms: ((t: number) => HumanArmSwingAngles) | undefined =
      !held && follow === undefined && !material && start < end
        ? prepareSwingHumanArmTrajectory(
            body,
            start,
            end,
            (t: number): IAutoMovieMotionHumanPosture => interval(t, undefined),
            sides,
          )
        : undefined;
    return (channels, followAt): IAutoMovieMotionHumanActionPlan.Read => {
      const requested: AutoMovieHumanSide[] = channels === undefined
        ? sides
        : sides.filter((side: AutoMovieHumanSide): boolean =>
            channels.includes(side === "left" ? "leftArm" : "rightArm"),
          );
      if (requested.length === 0)
        return (t, projection) => interval(t, followAt, projection);
      const clear: ReturnType<typeof prepareHumanArmSwing> =
        requested.length === sides.length
          ? swing
          : prepareHumanArmSwing(body, requested);
      if (held) {
        const inside: IAutoMovieMotionHumanPosture = interval(
          (start + end) / 2,
          undefined,
        );
        const still: IAutoMovieMotionHumanPosture = clear(inside);
        const opening: IAutoMovieMotionHumanPosture = interval(
          start,
          undefined,
        );
        const first: IAutoMovieMotionHumanPosture = opening === inside
          ? still
          : clear(opening);
        const closing: IAutoMovieMotionHumanPosture = interval(end, undefined);
        const last: IAutoMovieMotionHumanPosture = closing === inside
          ? still
          : closing === opening
            ? first
            : clear(closing);
        return (t, projection): IAutoMovieMotionHumanPosture => {
          const carried: IAutoMovieMotionHumanPosture = interval(
            t,
            undefined,
            projection,
          );
          return carried === inside
            ? still
            : carried === opening
              ? first
              : carried === closing
                ? last
                : clear(carried);
        };
      }
      return (t, projection): IAutoMovieMotionHumanPosture => {
        const carried: IAutoMovieMotionHumanPosture = interval(
          t,
          followAt,
          projection,
        );
        return clear(carried, undefined, arms?.(t));
      };
    };
  }
  const transfers: readonly Transfer[] = spans.map(prepareTransfer);
  const segment: ReturnType<
    typeof AutoMovieCoreKeyframeSearch.prepareSegment
  > = AutoMovieCoreKeyframeSearch.prepareSegment(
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
        time: k.time,
      }),
    ),
    contacts,
    yields,
    posture: preparePosture(),
    preparePosture,
  };
  const balanced: ReturnType<typeof supportBalance> = withContactWarnings(
    supportBalance(context, unbalanced),
    notices,
    helper,
  );
  if (failure === undefined) return balanced;
  return {
    ...balanced,
    success: false,
    errors: balanced.success
      ? failure.errors
      : [...failure.errors, ...balanced.errors],
  };
}
