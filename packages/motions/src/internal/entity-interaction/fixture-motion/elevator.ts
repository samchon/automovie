import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionProfile,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFixture,
  IAutoMovieMotionPose,
  IAutoMovieMotionProfile,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import {
  admitFixtureRange,
  admitFixtureLanding,
  admitFixturePrismaticJoint,
  admitFixtureSlide,
} from "../fixtureAdmission";

/* A close or open command on the elevator's clock. */
interface IDoorMove {
  start: number;
  opening: boolean;
}

/*
 * A door's share of the way from one state to the other over its time, held
 * outside it, on the minimum-jerk profile (Flash and Hogan 1985).
 */
function prepareDoorShare(
  duration: number,
): (start: number, t: number) => number {
  const {
    share,
  }: ReturnType<typeof AutoMovieEngineMotionSampling.prepareMinimumJerk> =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  return (start: number, t: number): number => share((t - start) / duration);
}

/**
 * Ride an elevator through its trips.
 *
 * Each trip shuts the doors from `start` over `doorTime`, then rides the car
 * from its landing to the trip's on the rated S-curve, whose end follows from
 * the distance and the caps, then opens the doors over `doorTime`; they stay
 * open until the next trip. Doors move on the minimum-jerk profile. A trip to
 * the landing the car stands at only shuts and reopens its doors. The
 * instants are `shut<k>`, `depart<k>`, `arrive<k>` and `open<k>` for the k-th
 * trip from 1.
 *
 * @param props The elevator, its landings, ride, doors and trips.
 * @returns The plan, or a refusal: a car link the rig lacks or that is not
 *   prismatic, a door link that is neither prismatic nor revolute, a landing
 *   index outside the landings, a rated cap or door time that is not
 *   positive, or a trip that starts before the previous trip's doors are
 *   open.
 */
export function elevator<Link extends string>(
  props: IAutoMovieMotionFixture.IElevatorProps<Link>,
): IAutoMovieMotionFixture.ISuccess<Link> | IAutoMovieMotionFixture.IFailure {
  const root: IAutoMovieRigidTransform = props.placement;
  const caps: IAutoMovieMotionFixture.IFailure | null =
    admitFixturePrismaticJoint(props.entity, props.car, "car") ??
    admitFixtureRange(
      "rated.speed",
      props.rated.speed,
      0,
      null,
      "m/s",
      props.rated.speed > 0,
    ) ??
    admitFixtureRange(
      "rated.acceleration",
      props.rated.acceleration,
      0,
      null,
      "m/s^2",
      props.rated.acceleration > 0,
    ) ??
    admitFixtureRange(
      "rated.jerk",
      props.rated.jerk,
      0,
      null,
      "m/s^3",
      props.rated.jerk > 0,
    ) ??
    admitFixtureRange(
      "doorTime",
      props.doorDuration,
      0,
      null,
      "s",
      props.doorDuration > 0,
    ) ??
    admitFixtureLanding("landing", props.landing, props.landings.length);
  if (caps !== null) return caps;
  const initialHeight: number = props.landings[props.landing]!;
  for (const [i, door] of (props.doors ?? []).entries()) {
    const refused: IAutoMovieMotionFixture.IFailure | null =
      admitFixtureSlide(props.entity, door.link, `doors[${i}].link`);
    if (refused !== null) return refused;
  }
  // Plan the trips in order: each car move and its two door moves.
  const moves: IAutoMovieMotionProfile.IPlan[] = [];
  const doors: IDoorMove[] = [];
  const instants: IAutoMovieMotionEntityPlan.IInstant[] = [];
  let at: number = props.landing;
  let ready: number = -Infinity;
  for (const [i, trip] of props.trips.entries()) {
    const refused: IAutoMovieMotionFixture.IFailure | null =
      admitFixtureLanding(
        `trips[${i}].to`,
        trip.to,
        props.landings.length,
      ) ??
      admitFixtureRange(
        `trips[${i}].start`,
        trip.start,
        ready,
        null,
        "s",
        trip.start >= ready,
      );
    if (refused !== null) return refused;
    const depart: number = trip.start + props.doorDuration;
    const move: IAutoMovieMotionProfile.IPlan =
      AutoMovieEngineMotionProfile.prepare({
        type: "jerk-limited",
        from: props.landings[at]!,
        to: props.landings[trip.to]!,
        start: depart,
        rate: props.rated.speed,
        acceleration: props.rated.acceleration,
        jerk: props.rated.jerk,
      });
    moves.push(move);
    doors.push(
      { start: trip.start, opening: false },
      { start: move.end, opening: true },
    );
    const k: number = i + 1;
    instants.push(
      { name: `shut${k}`, time: trip.start },
      { name: `depart${k}`, time: depart },
      { name: `arrive${k}`, time: move.end },
      { name: `open${k}`, time: move.end + props.doorDuration },
    );
    at = trip.to;
    ready = move.end + props.doorDuration;
  }
  const driving: ReturnType<
    typeof AutoMovieEngineKeyframeSearch.prepareFirstAfter
  > = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    moves.length,
    (index: number): number => moves[index]!.start,
  );
  const shutting: ReturnType<
    typeof AutoMovieEngineKeyframeSearch.prepareFirstAfter
  > = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    doors.length,
    (index: number): number => doors[index]!.start,
  );
  function car(t: number): number {
    return moves[driving(t) - 1]?.at(t).value ?? initialHeight;
  }
  const doorShare: (start: number, t: number) => number = prepareDoorShare(
    props.doorDuration,
  );
  function door(t: number): number {
    const move: IDoorMove | undefined = doors[shutting(t) - 1];
    if (move === undefined) return 0;
    const share: number = doorShare(move.start, t);
    return move.opening ? share : 1 - share;
  }
  const last: number = props.trips.length === 0 ? -Infinity : ready;
  return {
    success: true,
    plan: {
      entity: props.entity,
      start: props.trips[0]?.start ?? -Infinity,
      end: last,
      pose: (t: number): IAutoMovieMotionPose<Link> => {
        const travels: Partial<Record<Link, number>> = {};
        travels[props.car] = car(t);
        const share: number = door(t);
        for (const each of props.doors ?? [])
          travels[each.link] = share * each.open;
        return { root, links: {}, travels };
      },
      rate: (): null => null,
      cycles: [],
      instants,
    },
  };
}
