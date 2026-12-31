import { AutoMovieGeometryMath, AutoMovieGeometryVector3 } from "@automovie/geometry";

import type { ICornerTurn } from "./ICornerTurn";
import type { IUpright } from "./IUpright";
import type { IWayShape } from "./IWayShape";

/**
 * Give each corner a stretch of the parameter on which the way stands, so that its frame can
 * turn there.
 *
 * A whole turn takes as much of the parameter as the whole way. How long it lasts is decided
 * by the timing from the limits of the turn, and not by this share.
 *
 * @returns The way with both ends of each such stretch among its corners. A declared point
 *   at a corner is passed when the turn begins. The up direction is that of the same place.
 */
export function openCorners(
  shape: IWayShape & { readonly up?: IUpright },
  corners: readonly ICornerTurn[],
): IWayShape & { readonly up?: IUpright } {
  const shares: readonly number[] = corners.map(
    ({ angle }) => angle / WHOLE_TURN,
  );
  const whole: number = shares.reduce((sum, share) => sum + share, 1);
  /** The new parameter of an old one, behind the stretch that opens there or before it. */
  const move = (at: number, behind: boolean): number =>
    corners.reduce((sum, corner, index) => (corner.at < at || (behind && corner.at === at) ? sum + shares[index]! : sum), at) /
      whole;
  /** The old parameter of a new one. */
  const former = (at: number): number => {
    let old: number = at * whole;
    for (const [index, corner] of corners.entries()) {
      if (old <= corner.at) break;
      old = Math.max(corner.at, old - shares[index]!);
    }
    return old;
  };
  const { times, coefficients } = shape.place;
  const place: { readonly times: number[]; readonly coefficients: number[] } = {
    times: [move(times[0]!, true)],
    coefficients: [],
  };
  for (let piece: number = 0; piece < times.length - 1; ++piece) {
    const cubics: readonly number[] = coefficients.slice(
      12 * piece,
      12 * piece + 12,
    );
    if (corners.some(({ at }) => at === times[piece])) {
      place.coefficients.push(
        ...cubics.map((value, index) => (index % 4 === 0 ? value : 0)),
      );
      place.times.push(move(times[piece]!, true));
    }
    place.coefficients.push(
      ...cubics.map((value, index) => value * AutoMovieGeometryMath.pow(whole, index % 4)),
    );
    place.times.push(move(times[piece + 1]!, false));
  }
  const { up } = shape;
  return {
    place,
    passes: shape.passes.map((at) => move(at, false)),
    corners: [...new Set([...shape.corners, ...corners.map(({ at }) => at)])].sort((
      a,
      b,
    ) => a - b)
      .flatMap((at) => (corners.some((corner) => corner.at === at) ? [move(at, false), move(at, true)] : [move(at, false)])),
    farthest: shape.farthest,
    backward: (at) => shape.backward(former(at)),
    ...(up && {
      up: {
        read: (at, toward) => {
          const { direction, change } = up.read(former(at), former(toward));
          return { direction, change: AutoMovieGeometryVector3.scale(change, whole) };
        },
        bounds: (from, to) => up.bounds(former(from), former(to)),
      },
    }),
  };
}

/** Degrees of a turn that take as much of the parameter as the whole way. */
const WHOLE_TURN = 360;
