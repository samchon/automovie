import type { IAutoMovieLoftSectionFrame, IAutoMovieViewPart } from "@automovie/interface";

import type { V } from "./V";

export function address(part: IAutoMovieViewPart, domain: readonly [number, number], p: readonly number[], guess: number): [number, number] {
  // The signed distance of the point ahead of the section plane at a station, and the point in that station's frame.
  function read(station: number): IAddressReadResult {
    const frame: IAutoMovieLoftSectionFrame = part.axis.at(station);
    const q: V = [
      p[0]! - frame.origin[0],
      p[1]! - frame.origin[1],
      p[2]! - frame.origin[2],
    ];
    const normal: V = [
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
  // The steps taken so far, each station with its offset.
  const steps: IAddressStep[] = [];
  let station: number = clamp(guess);
  for (let i: number = 0; i < ADDRESS_STEPS; ++i) {
    const { ahead, frame, q } = read(station);
    const previous: IAddressStep | undefined = steps.at(-1);
    // Landed: under the threshold, or the secant no longer moves the station (the frames' own rounding).
    if (Math.abs(ahead) <= ADDRESS_MM || station === previous?.station) {
      if (Math.abs(ahead) > ADDRESS_FLOOR_MM) break;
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
    steps.push({ station, ahead });
    station = next;
  }
  throw new Error(
    "join loop: a point has no address on the chart of " + part.name + " (station " + station + " mm after " + ADDRESS_STEPS + " steps)",
  );
}

/*
 * How near a section plane a point is taken to lie in it, mm: a picometre. The station's own error is this over `1 - d / R` for a
 * point `d` from the path on a turn of radius `R`, so under a nanometre wherever the search converges at all: stopped at a
 * nanometre from the plane, stations inside a turn of 48.3 mm came back 1.9e-9 to 2.6e-9 mm short at 20 mm from the path.
 */
const ADDRESS_MM: number = 1e-12;

/*
 * The distance from the plane under which a search that has stopped shrinking is taken as landed, mm: a path's frames are
 * computed in doubles, and far along a long path their rounding can hold the distance above a picometre.
 */
const ADDRESS_FLOOR_MM: number = 1e-9;

/*
 * Steps a point's station is sought in: the secant lands in under ten from 40 mm away on a made turn; a search that needs more is refused.
 */
const ADDRESS_STEPS: number = 64;

interface IAddressReadResult {
  ahead: number;
  frame: IAutoMovieLoftSectionFrame;
  q: V;
}

/*
 * One addressing step: its station and the point's offset ahead of it, mm.
 */
interface IAddressStep {
  station: number;
  ahead: number;
}
