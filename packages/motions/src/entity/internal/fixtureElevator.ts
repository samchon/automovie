import {
  AutoMovieEngineMotionProfile,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  IAutoMovieMotionEntityPlan,
  IAutoMovieMotionFixture,
  IAutoMovieMotionPose,
  IAutoMovieMotionProfile,
} from "@automovie/interface";

import { fixtureAdmission } from "./fixtureAdmission";
import { fixtureFrame } from "./fixtureFrame";

/*
 * An elevator's trips, as `AutoMovieMotionFixture.elevator` documents them:
 * doors shut, the car rides the rated S-curve, doors open.
 */
export function fixtureElevator<Link extends string>(
  props: IAutoMovieMotionFixture.IElevatorProps<Link>,
): IAutoMovieMotionFixture.ISuccess<Link> | IAutoMovieMotionFixture.IFailure {
  const caps: IAutoMovieMotionFixture.IFailure | null =
    fixtureAdmission.prismatic(props.entity, props.car, "car") ??
    fixtureAdmission.range(
      "rated.speed",
      props.rated.speed,
      0,
      null,
      "m/s",
      props.rated.speed > 0,
    ) ??
    fixtureAdmission.range(
      "rated.acceleration",
      props.rated.acceleration,
      0,
      null,
      "m/s^2",
      props.rated.acceleration > 0,
    ) ??
    fixtureAdmission.range(
      "rated.jerk",
      props.rated.jerk,
      0,
      null,
      "m/s^3",
      props.rated.jerk > 0,
    ) ??
    fixtureAdmission.range(
      "doorTime",
      props.doorTime,
      0,
      null,
      "s",
      props.doorTime > 0,
    ) ??
    fixtureAdmission.landing("landing", props.landing, props.landings.length);
  if (caps !== null) return caps;
  for (const [i, door] of (props.doors ?? []).entries()) {
    const refused: IAutoMovieMotionFixture.IFailure | null =
      fixtureAdmission.slide(props.entity, door.link, `doors[${i}].link`);
    if (refused !== null) return refused;
  }
  // Plan the trips in order: each car move and its two door moves.
  const moves: IAutoMovieMotionProfile.IPlan[] = [];
  const shuts: number[] = [];
  const opens: number[] = [];
  const instants: IAutoMovieMotionEntityPlan.IInstant[] = [];
  let at: number = props.landing;
  let ready: number = -Infinity;
  for (const [i, trip] of props.trips.entries()) {
    const refused: IAutoMovieMotionFixture.IFailure | null =
      fixtureAdmission.landing(
        `trips[${i}].to`,
        trip.to,
        props.landings.length,
      ) ??
      fixtureAdmission.range(
        `trips[${i}].start`,
        trip.start,
        ready,
        null,
        "s",
        trip.start >= ready,
      );
    if (refused !== null) return refused;
    const depart: number = trip.start + props.doorTime;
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
    shuts.push(trip.start);
    opens.push(move.end);
    const k: number = i + 1;
    instants.push(
      { name: `shut${k}`, seconds: trip.start },
      { name: `depart${k}`, seconds: depart },
      { name: `arrive${k}`, seconds: move.end },
      { name: `open${k}`, seconds: move.end + props.doorTime },
    );
    at = trip.to;
    ready = move.end + props.doorTime;
  }
  function car(seconds: number): number {
    // The last move begun by this second sets the car; before the first,
    // the car stands at its landing.
    let value: number = props.landings[props.landing]!;
    for (const move of moves)
      if (seconds >= move.start) value = move.at(seconds).value;
    return value;
  }
  function door(seconds: number): number {
    // Shut before the first trip; each trip shuts from its start and opens
    // from its arrival, the share of the way open in [0, 1].
    let share: number = 0;
    for (let i: number = 0; i < shuts.length; ++i) {
      if (seconds >= shuts[i]!)
        share = 1 - doorShare(shuts[i]!, props.doorTime, seconds);
      if (seconds >= opens[i]!)
        share = doorShare(opens[i]!, props.doorTime, seconds);
    }
    return share;
  }
  const last: number = props.trips.length === 0 ? -Infinity : ready;
  return {
    success: true,
    plan: {
      entity: props.entity,
      from: props.trips[0]?.start ?? -Infinity,
      to: last,
      pose: (seconds: number): IAutoMovieMotionPose<Link> => {
        const travels: Partial<Record<Link, number>> = {};
        travels[props.car] = car(seconds);
        const share: number = door(seconds);
        for (const each of props.doors ?? [])
          travels[each.link] = share * each.open;
        return { root: fixtureFrame.copy(props.placement), links: {}, travels };
      },
      rate: (): null => null,
      cycles: [],
      instants,
    },
  };
}

/*
 * A door's share of the way from one state to the other over its time, held
 * outside it, on the minimum-jerk profile (Flash and Hogan 1985).
 */
function doorShare(start: number, duration: number, seconds: number): number {
  return AutoMovieEngineMotionSampling.minimumJerkShare(
    (seconds - start) / duration,
  );
}
