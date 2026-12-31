import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { Bounds } from "../path-playing/Bounds";
import type { ISurfaceChart } from "./ISurfaceChart";
import { boundDirection } from "./boundDirection";
import { scaleBounds } from "./scaleBounds";

/**
 * A ball, whose coordinates are places in space from its centre.
 *
 * A straight line between two of them lies under the great circle through both, so its
 * places drawn out to the surface are the shortest way.
 *
 * @param centre From the site to the centre.
 */
export function chartBall(
  centre: IAutoMovieVector3,
  radius: number,
): ISurfaceChart {
  const V = AutoMovieGeometryVector3;
  const Q = AutoMovieGeometryQuaternion;
  const distance: number = V.length(centre);
  const list = ({ x, y, z }: IAutoMovieVector3): readonly number[] => [x, y, z];
  const vector = ([x, y, z]: readonly number[]): IAutoMovieVector3 => ({
    x: x!,
    y: y!,
    z: z!,
  });
  const up: ISurfaceChart["up"] = (at, rate) => {
    const size: number = V.length(vector(at));
    const direction: IAutoMovieVector3 = V.scale(vector(at), 1 / size);
    return {
      direction,
      change: V.scale(
        V.addScaled(vector(rate), direction, -V.dot(vector(rate), direction)),
        1 / size,
      ),
    };
  };
  return {
    up,
    locate: ({ along, across = 0 }) => {
      // A positive turn about Z leads to -X, and one about X to +Z.
      const turn: IAutoMovieQuaternion = Q.multiply(
        Q.fromAxisAngleVector({ x: 0, y: 0, z: -along / radius }), Q.fromAxisAngleVector({ x: across / radius, y: 0, z: 0 }),
      );
      return { at: list(V.scale(Q.rotateVector(turn, centre), -1)), out: 0 };
    },
    enter: (place) => {
      const from: IAutoMovieVector3 = V.subtract(place, centre);
      const size: number = V.length(from);
      return { at: list(V.scale(from, distance / size)), miss: Math.abs(size - distance) };
    },
    turn: (_, direction) => list(direction),
    lift: (at, rate) => {
      const { direction, change } = up(at, rate);
      return { place: V.addScaled(centre, direction, distance), rate: V.scale(change, distance) };
    },
    bounds: (terms, from, to) => {
      const direction: Bounds | null = boundDirection(terms, from, to);
      return direction && { place: scaleBounds(direction, distance), up: direction };
    },
    period: null, widest: Math.PI / 3, breaks: [],
    outside: () => 0,
  };
}
