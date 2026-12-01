import { AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieMotionHumanChannelClaim,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPlayback,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMoviePose,
} from "@automovie/interface";

import { HumanPreparedPlayback } from "../../perform/internal/HumanPreparedPlayback";
import { HumanArmSwing } from "../../posture/internal/HumanArmSwing";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanFloorRest } from "../../posture/internal/prepareHumanFloorRest";
import { prepareHumanPoseResolution } from "../../posture/internal/prepareHumanPoseResolution";
import { prepareHumanPostureProjection } from "../../posture/internal/prepareHumanPostureProjection";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { prepareSupportHelperGrip } from "./prepareSupportHelperGrip";
import { prepareSupportInterval } from "./prepareSupportInterval";
import { supportBalance } from "./supportBalance";
import { supportTrajectory } from "./supportTrajectory";
import { supportHeldSocket } from "./supportHeldSocket";
import { supportLimbSeed } from "./supportLimbSeed";
import { supportWindows } from "./supportWindows";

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
  keys: readonly supportPlan.IKey[],
  duration: number,
  entry: IAutoMovieMotionHumanPosture,
  trajectory: supportTrajectory.ITrajectory | undefined,
  routes: ReadonlyMap<number, supportTrajectory.ILeg[]>,
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  // Each floor foot holds one sole socket through its window, which the
  // window declares and every interval of it turns the foot about.
  const socket: ReturnType<typeof supportHeldSocket> = supportHeldSocket(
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
  const follow: ReturnType<typeof prepareSupportHelperGrip> =
    prepareSupportHelperGrip(context, contacts, duration);
  const floor: ReturnType<typeof prepareHumanFloorRest.height> =
    prepareHumanFloorRest.height(body);
  const intervals: ReturnType<typeof prepareSupportInterval>[] = keys
    .slice(0, Math.max(1, keys.length - 1))
    .map(
      (
        key: supportPlan.IKey,
        i: number,
      ): ReturnType<typeof prepareSupportInterval> =>
        prepareSupportInterval(
          body,
          key,
          keys[Math.min(i + 1, keys.length - 1)]!,
          key.place,
          socket,
          trajectory?.material,
          floor,
        ),
    );

  // A trajectory's level feet stay flat on their fixture at the keys and
  // through every interval that holds them at both ends.
  // Each stepping foot's stretch, carried by the root between its keys.
  const swung: Map<number, supportTrajectory.Write[]> = new Map(
    [...routes].map(
      ([index, legs]: [number, supportTrajectory.ILeg[]]): [
        number,
        supportTrajectory.Write[],
      ] => [
        index,
        legs.map((leg: supportTrajectory.ILeg): supportTrajectory.Write => {
          // The foot turns from the rotation its key before solved to the
          // one its key after solves, so the trajectory meets both keys and
          // keeps the swinging ankle where they keep it.
          const after: supportPlan.IKey =
            keys[Math.min(index + 1, keys.length - 1)]!;
          const before: IAutoMoviePose = resolveHumanPosture(
            body,
            keys[index]!.posture,
          );
          const later: IAutoMoviePose = resolveHumanPosture(
            body,
            after.posture,
          );
          const foot: SwungFoot = `${leg.side}Foot`;
          const write: supportTrajectory.Write = supportTrajectory.carried(
            body,
            leg,
            keys[index]!.posture.root,
            after.posture.root,
            [
              poseBones(body, before, undefined, new Set([foot])).get(foot)!
                .worldRotation,
              poseBones(body, later, undefined, new Set([foot])).get(foot)!
                .worldRotation,
            ],
          );
          // The swinging leg keeps one trajectory of knee between its keys
          // (`supportLimbSeed`), so no instant's own fit turns the knee
          // onto another bend.
          const limb: SwungLimb = `${leg.side}Leg`;
          const seed: ReturnType<typeof supportLimbSeed> = supportLimbSeed(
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
      ],
    ),
  );

  const flat: supportTrajectory.IBearings | undefined = supportTrajectory.bearings(
    body,
    trajectory,
    keys,
  );

  // An arm hangs through an interval where neither of its keys lays its
  // hand on anything, though the hand may take a hold later (a wall run's
  // hands before the catch).
  const free: AutoMovieHumanSide[][] = intervals.map(
    (
      _: ReturnType<typeof prepareSupportInterval>,
      index: number,
    ): AutoMovieHumanSide[] =>
      (["left", "right"] as const).filter((side: AutoMovieHumanSide): boolean =>
        [keys[index]!, keys[Math.min(index + 1, keys.length - 1)]!].every(
          (key: supportPlan.IKey): boolean =>
            !key.contacts.some(
              (contact: IAutoMovieMotionHumanSupport.IContact): boolean =>
                contact.part === `${side}Hand`,
            ),
        ),
      ),
  );
  const armTrajectory: Array<IArmTrajectory | undefined> = [];

  /*
   * Carry a support interval, its hanging arms let out of the legs and trunk
   * the keys move under them (`HumanArmSwing`).
   */
  function transfer(
    index: number,
    seconds: number,
    channels?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[1],
    resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
    projection?: ReturnType<typeof prepareHumanPostureProjection>,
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
          armTrajectory[index]?.read(seconds),
        );
  }

  /*
   * Carry a support interval after the containing transfer has been selected.
   */
  function interval(
    index: number,
    seconds: number,
    channels?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[1],
    resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
    projection?: ReturnType<typeof prepareHumanPostureProjection>,
  ): IAutoMovieMotionHumanPosture {
    const a: supportPlan.IKey = keys[index]!;
    const b: supportPlan.IKey = keys[Math.min(index + 1, keys.length - 1)]!;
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
        : supportTrajectory.apply(flat?.keys[index], a.posture, 0);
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
      return supportTrajectory.apply(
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
    const supported: IAutoMovieMotionHumanPosture = supportTrajectory.apply(
      flat?.intervals[index],
      supportTrajectory.apply(swung.get(index), posed, w),
      0,
    );
    return follow?.(supported, seconds, channels) ?? supported;
  }
  const unbalanced: IAutoMovieMotionHumanActionPlan = {
    duration,
    events: keys.slice(1).map(
      (k: supportPlan.IKey): IOfUnbalancedResult => ({
        name: k.name,
        share: k.seconds / duration,
      }),
    ),
    contacts,
    yields,
    prepare: (): void => {
      for (const interval of intervals) interval.prepare();
      if (follow === undefined && trajectory?.material === undefined)
        free.forEach((sides: AutoMovieHumanSide[], index: number): void => {
          const from: number = keys[index]!.seconds;
          const to: number = keys[index + 1]?.seconds ?? duration;
          // The body's fixed keys and foot writers can change this curve
          // only through the interval's prepared observations.
          const revision: number = intervals[index]!.revision;
          if (
            sides.length !== 0 &&
            from < to &&
            armTrajectory[index]?.revision !== revision
          )
            armTrajectory[index] = {
              revision,
              read: HumanArmSwing.trajectory(
                body,
                from,
                to,
                (second: number): IAutoMovieMotionHumanPosture =>
                  interval(index, second),
                sides,
              ),
            };
        });
    },
    posture: (
      t: number,
      _channels?: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>[1],
      resolution?: Parameters<typeof prepareHumanPoseResolution>[0],
      projection?: ReturnType<typeof prepareHumanPostureProjection>,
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
  const planned: IAutoMovieMotionHumanActionPlan = supportBalance(
    context,
    unbalanced,
  );
  if (
    planned.posture === unbalanced.posture &&
    follow === undefined &&
    keys.every(
      (key: supportPlan.IKey, i: number): boolean =>
        i === 0 || key.seconds > keys[i - 1]!.seconds,
    )
  )
    HumanPreparedPlayback.attach(planned, body, {
      mode: "posture",
      phases: keys.slice(0, -1).map(
        (
          key: supportPlan.IKey,
          i: number,
        ): IAutoMovieMotionHumanPlayback.IPhase => ({
          from: key.seconds,
          to: keys[i + 1]!.seconds,
          sample: (
            ...[seconds, channels, resolution, projection]: Parameters<
              IAutoMovieMotionHumanActionPlan["posture"]
            >
          ): IAutoMovieMotionHumanPlayback.ISample => ({
            posture:
              seconds === keys[i + 1]!.seconds
                ? planned.posture(seconds, channels, resolution, projection)
                : transfer(i, seconds, channels, resolution, projection),
          }),
        }),
      ),
    });
  return planned;
}

/*
 * The support sequence's plan from its solved keys: the contact windows, the
 * overlay channels, the carried interval between every two keys, a staged
 * trajectory's foot writers, the balance request and the prepared playback.
 * `support.plan` solves the keys; this module owns everything after them.
 */
export namespace supportPlan {
  /*
   * A key posture of the plan.
   */
  export interface IKey {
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
    place: supportTrajectory.Place;
  }
}

/*
 * The record of `IOfUnbalancedResult`'s site.
 */
type IOfUnbalancedResult = { name: string; share: number };

/* A free arm curve on one prepared state of its support interval. */
interface IArmTrajectory {
  revision: number;
  read: ReturnType<typeof HumanArmSwing.trajectory>;
}

/*
 * A leg a step swings.
 */
type SwungLimb = "leftLeg" | "rightLeg";

/*
 * The foot of a leg a step swings.
 */
type SwungFoot = "leftFoot" | "rightFoot";
