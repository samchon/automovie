import type {
  IAutoMovieBuiltPlacementBody,
  IAutoMovieBuiltPlacementBounds,
  IAutoMovieSubjectBox,
} from "@automovie/interface";
import { footprintsOverlap } from "../built-placement/footprintsOverlap";

/*
 * The solid a subject bears on, chosen from the solids it stands over.
 *
 * Nearest underside rather than highest: a subject resting on a low board and a
 * subject sunk into a high one are different answers, and choosing the highest
 * part would report the first as floating by the height of the second.
 *
 * A subject over none of the solids gets the first of them rather than the
 * union. It is over no part, so any part answers `not-over-support`, which is
 * the truth; the union would have said it stands over the body, and a notch in
 * an L-shaped body is exactly where that reappears. A single-solid body, and a
 * subject that did not resolve, yield the body's own box.
 */
export function bearingSolid(
  body: IAutoMovieBuiltPlacementBody,
  subject: IAutoMovieBuiltPlacementBounds | null,
): IAutoMovieSubjectBox {
  if (subject === null || body.solids.length < 2) return body.bounds;
  const over: IAutoMovieSubjectBox[] = body.solids.filter(
    (solid: IAutoMovieSubjectBox): boolean =>
      footprintsOverlap(solid, subject),
  );
  if (over.length === 0) return body.solids[0]!;
  return over.reduce(
    (
      best: IAutoMovieSubjectBox,
      solid: IAutoMovieSubjectBox,
    ): IAutoMovieSubjectBox =>
      Math.abs(solid.max.y - subject.min.y) <
      Math.abs(best.max.y - subject.min.y)
        ? solid
        : best,
  );
}
