import { AutoMovieGeometryMath } from "@automovie/geometry";

interface IDirection {
  readonly cos: number;
  readonly sin: number;
  readonly depth: number;
  readonly square: number;
}

/** A one-degree chord misses less than 0.02 mm on a girth of a metre. */
export const HUMAN_TAPE_DIRECTIONS: readonly IDirection[] = Object.freeze(
  Array.from({ length: 360 }, (_, degree: number): IDirection => {
    const angle: number = degree * Math.PI / 180;
    return Object.freeze({
      cos: AutoMovieGeometryMath.cos(angle),
      sin: AutoMovieGeometryMath.sin(angle),
      // Keep the calliper's own argument reduction at the quarter turn.
      depth: AutoMovieGeometryMath.cos((degree - 90) * Math.PI / 180),
      square: 1 - AutoMovieGeometryMath.cos(4 * angle),
    });
  }),
);
