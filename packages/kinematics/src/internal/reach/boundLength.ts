import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ReachStep } from "./ReachStep";

/**
 * Bound the distance of two points between which only slides lie.
 *
 * The greatest length lies at a corner of the ranges, because a length has no greatest value
 * between two ends. The least one is found for each slide by itself where all stand square to
 * each other. Any other set gets 0, which is never too long.
 *
 * @param between From the first point to the second one while all slides are at rest.
 *
 * @reference [S. Boyd and L. Vandenberghe, Convex Optimization (Cambridge University Press, 2004), Ch. 2 & 8](https://web.stanford.edu/~boyd/cvxbook/): a convex Euclidean norm attains its maximum at extreme vertices of a box and minimizes separably along orthogonal axes.
 */
export function boundLength(
  between: IAutoMovieVector3,
  slides: readonly Extract<ReachStep, { readonly type: "slide" }>[],
): ILengthBound {
  const { addScaled, dot, length } = AutoMovieGeometryVector3;
  const reach = ({ least, most }: ILengthBound): number => Math.max(
    Math.abs(least),
    Math.abs(most),
  );
  const endless: boolean = slides.some((slide) => reach(slide) === Infinity);
  let most: number = endless ? Infinity : length(between);
  if (!endless && slides.length > CORNERS)
    most += slides.reduce((
    sum: number,
    slide,
  ): number => sum + reach(slide), 0);
  else if (!endless)
    most = slides
      .reduce(
        (
          points: readonly IAutoMovieVector3[],
          slide,
        ): readonly IAutoMovieVector3[] =>
          points.flatMap((point) => [addScaled(point, slide.direction, slide.least), addScaled(point, slide.direction, slide.most)]),
        [between],
      )
      .reduce((greatest: number, point: IAutoMovieVector3): number => Math.max(greatest, length(point)), 0);

  const square: boolean = slides.every((one, index: number) =>
    slides.slice(0, index).every(
      (other) => Math.abs(dot(one.direction, other.direction)) < SQUARE,
    ),
  );
  if (!square) return { least: 0, most };
  const nearest: IAutoMovieVector3 = slides.reduce(
    (
      point: IAutoMovieVector3,
      { direction, least, most: end },
    ): IAutoMovieVector3 =>
      addScaled(
        point,
        direction,
        Math.min(end, Math.max(least, -dot(between, direction))),
      ),
    between,
  );
  return { least: length(nearest), most };
}

/** Slides in a row whose corners are all tried. */
const CORNERS: number = 3;

/** Product of two unit directions below which they stand square to each other. */
const SQUARE: number = 1e-12;

/** Least and greatest length. */
interface ILengthBound {
  readonly least: number;
  readonly most: number;
}
