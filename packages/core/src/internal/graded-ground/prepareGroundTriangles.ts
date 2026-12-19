import type { IAutoMovieHeightRule } from "@automovie/interface";

import type { IGradedGround } from "./IGradedGround";
import { divideGround } from "./divideGround";
import { prepareGradedGround } from "./prepareGradedGround";
import type { IGroundDrawing } from "./IGroundDrawing";

/**
 * Prepare a graded rule for drawing. Surfaces that share a rule object share the
 * result while its content is unchanged, so one ground is divided once however
 * many areas it is drawn in. The last one is also known by its content, because
 * surfaces read back from a file each hold a copy.
 *
 * @throws {Error} If its tolerance takes too many triangles.
 */
export function prepareGroundTriangles(
  rule: IAutoMovieHeightRule.IGraded,
): IGroundDrawing {
  const content: string = JSON.stringify(rule, keepNegativeZero);
  const known: ICachedGround | undefined = DRAWINGS.get(rule);
  if (known !== undefined && known.content === content) return known.drawing;
  let entry: ICachedGround;
  if (last !== null && last.content === content) {
    entry = last;
  } else {
    const ground: IGradedGround = prepareGradedGround(rule);
    entry = {
      content,
      drawing: { ground, triangles: divideGround(ground) },
    };
    last = entry;
  }
  DRAWINGS.set(rule, entry);
  return entry.drawing;
}

/** One drawing and the text of the rule that made it. */
interface ICachedGround {
  readonly content: string;
  readonly drawing: IGroundDrawing;
}

/** The drawing made last, with the text of its rule. */
let last: ICachedGround | null = null;

const DRAWINGS: WeakMap<IAutoMovieHeightRule.IGraded, ICachedGround> =
  new WeakMap();

/** Keeps a negative zero apart from zero, which JSON text does not. */
function keepNegativeZero(_key: string, value: unknown): unknown {
  return typeof value === "number" && Object.is(value, -0) ? "-0" : value;
}
