import type { IAutoMovieDrawingFrame, IAutoMovieDrawingView, IAutoMovieVector3 } from "@automovie/interface";

import { DRAWING_EPSILON } from "./DRAWING_EPSILON";
import { cross as crossVector3 } from "../vectors/vector3/cross";
import { length as lengthVector3 } from "../vectors/vector3/length";
import { normalize as normalizeVector3 } from "../vectors/vector3/normalize";
import { requireOptionalDepth } from "./requireOptionalDepth";
import { scale as scaleVector3 } from "../vectors/vector3/scale";

export function drawingFrame(
  view: IAutoMovieDrawingView,
): IAutoMovieDrawingFrame {
  if (
    lengthVector3(view.direction) <=
    DRAWING_EPSILON
  )
    throw new Error(`drawing view "${view.id}" direction must be non-zero`);
  if (lengthVector3(view.up) <= DRAWING_EPSILON)
    throw new Error(`drawing view "${view.id}" up must be non-zero`);
  if (view.scale <= 0)
    throw new Error(
      `drawing view "${view.id}" scale must be > 0, but was ${view.scale}`,
    );
  requireOptionalDepth(view.depth, `drawing view "${view.id}" depth`);
  requireOptionalDepth(view.overhead, `drawing view "${view.id}" overhead`);

  const normal: IAutoMovieVector3 = normalizeVector3(
    scaleVector3(view.direction, -1),
  );
  const raw: IAutoMovieVector3 = crossVector3(
    view.up,
    normal,
  );
  if (lengthVector3(raw) <= DRAWING_EPSILON)
    throw new Error(
      `drawing view "${view.id}" up must not be parallel to its direction`,
    );
  const right: IAutoMovieVector3 = normalizeVector3(raw);
  const up: IAutoMovieVector3 = crossVector3(normal, right);
  return {
    origin: view.origin,
    right:
      view.projection === "reflected-ceiling-plan"
        ? scaleVector3(right, -1)
        : right,
    up,
    normal,
  };
}
