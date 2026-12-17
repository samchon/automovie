import type { IAutoMovieHeightRule } from "@automovie/interface";

import type { IGradedGround } from "./IGradedGround";
import { type IGroundTriangles, divideGround } from "./divideGround";
import { prepareGradedGround } from "./prepareGradedGround";

/** A graded ground with the triangles that it is drawn in. */
export interface IGroundDrawing {
  readonly ground: IGradedGround;
  readonly triangles: IGroundTriangles;
}

/**
 * Prepare a graded rule for drawing. Surfaces that share a rule object share the
 * result, so one ground is divided once however many areas it is drawn in. The
 * last one is also known by its content, because surfaces read back from a file
 * each hold a copy.
 *
 * @throws {Error} If its tolerance takes too many triangles.
 */
export function prepareGroundTriangles(
  rule: IAutoMovieHeightRule.IGraded,
): IGroundDrawing {
  const known: IGroundDrawing | undefined = DRAWINGS.get(rule);
  if (known !== undefined) return known;
  const content: string = JSON.stringify(rule);
  if (last?.content !== content) {
    const ground: IGradedGround = prepareGradedGround(rule);
    last = {
      content,
      drawing: { ground, triangles: divideGround(ground) },
    };
  }
  DRAWINGS.set(rule, last.drawing);
  return last.drawing;
}

/** The drawing made last, with the text of its rule. */
let last: {
  readonly content: string;
  readonly drawing: IGroundDrawing;
} | null = null;

const DRAWINGS: WeakMap<IAutoMovieHeightRule.IGraded, IGroundDrawing> =
  new WeakMap();
