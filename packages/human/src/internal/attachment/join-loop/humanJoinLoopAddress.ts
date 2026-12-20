import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftSectionFrame,
  IAutoMovieViewPart,
} from "@automovie/interface";

import { HUMAN_JOIN_LOOP_ADDRESS_FLOOR_MM } from "./HUMAN_JOIN_LOOP_ADDRESS_FLOOR_MM";
import { HUMAN_JOIN_LOOP_ADDRESS_MM } from "./HUMAN_JOIN_LOOP_ADDRESS_MM";
import { HUMAN_JOIN_LOOP_ADDRESS_STEPS } from "./HUMAN_JOIN_LOOP_ADDRESS_STEPS";
import type { IHumanJoinLoopAddressRead } from "./IHumanJoinLoopAddressRead";
import type { IHumanJoinLoopAddressStep } from "./IHumanJoinLoopAddressStep";

/**
 * A world point's address on a part's chart: the station at which the point lies in the path's section plane, mm, and its polar
 * angle in that station's frame, rad.
 *
 * The section plane's normal is `v x u` (`AutoMovieGeometryLoftFrame`), and a point `d` ahead of a section along it lies about `d` of
 * station ahead, so the first step is that distance and lands on a straight path; round a turn the distance to the plane is
 * brought to zero by the secant through the last two stations, which does not depend on how tight the turn is (stepped by the
 * distance alone, a made turn whose tightest radius is 1.6 times the point's distance had not landed in 64 steps).
 *
 * @param part The part whose chart is read.
 * @param domain The part's stations, mm.
 * @param p The point, mm.
 * @param guess The station the search starts at.
 */
export function humanJoinLoopAddress(
  part: IAutoMovieViewPart,
  domain: readonly [number, number],
  p: readonly number[],
  guess: number,
): [number, number] {
  // The signed distance of the point ahead of the section plane at a station, and the point in that station's frame.
  function read(station: number): IHumanJoinLoopAddressRead {
    const frame: IAutoMovieLoftSectionFrame = part.axis.at(station);
    const q: AutoMovieVector3Tuple = [
      p[0]! - frame.origin[0],
      p[1]! - frame.origin[1],
      p[2]! - frame.origin[2],
    ];
    const normal: AutoMovieVector3Tuple = [
      frame.v[1] * frame.u[2] - frame.v[2] * frame.u[1],
      frame.v[2] * frame.u[0] - frame.v[0] * frame.u[2],
      frame.v[0] * frame.u[1] - frame.v[1] * frame.u[0],
    ];
    return {
      ahead: q[0] * normal[0] + q[1] * normal[1] + q[2] * normal[2],
      frame,
      q,
    };
  }
  function clamp(station: number): number {
    return Math.min(domain[1], Math.max(domain[0], station));
  }
  // The last step taken, its station with its offset.
  let previous: IHumanJoinLoopAddressStep | undefined;
  let station: number = clamp(guess);
  for (let i: number = 0; i < HUMAN_JOIN_LOOP_ADDRESS_STEPS; ++i) {
    const { ahead, frame, q } = read(station);
    // Landed: under the threshold, or the secant no longer moves the station (the frames' own rounding).
    if (
      Math.abs(ahead) <= HUMAN_JOIN_LOOP_ADDRESS_MM ||
      station === previous?.station
    ) {
      if (Math.abs(ahead) > HUMAN_JOIN_LOOP_ADDRESS_FLOOR_MM) break;
      return [
        station,
        Math.atan2(
          q[0] * frame.v[0] + q[1] * frame.v[1] + q[2] * frame.v[2],
          q[0] * frame.u[0] + q[1] * frame.u[1] + q[2] * frame.u[2],
        ),
      ];
    }
    // The first step is the distance itself; every later one is the secant through the last two stations.
    const slope: number | null =
      previous === undefined
        ? null
        : (ahead - previous.ahead) / (station - previous.station);
    const next: number = clamp(
      slope !== null && slope !== 0 && Math.abs(slope) !== Infinity
        ? station - ahead / slope
        : station + ahead,
    );
    previous = { station, ahead };
    station = next;
  }
  throw new Error(
    "join loop: a point has no address on the chart of " + part.name + " (station " + station + " mm after " + HUMAN_JOIN_LOOP_ADDRESS_STEPS + " steps)",
  );
}
