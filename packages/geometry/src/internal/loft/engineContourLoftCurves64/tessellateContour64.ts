import type {
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";

import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import { assertCurve64 } from "../../curve/engineCurve/assertCurve64";
import { clone } from "../../curve/engineCurveMath64/clone";
import { controls } from "./controls";
import { hasArea } from "./hasArea";
import type { IContourTessellation64 } from "./IContourTessellation64";
import { keepMovingLeaves } from "./keepMovingLeaves";
import { partition } from "./partition";
import { restoreContourArea } from "./restoreContourArea";

/** Default leaf budget across a full closed contour tessellation. */
const MAX_CONTOUR_LEAVES: number = 16_384;

/**
 * Tessellate a closed cubic Bézier contour and tell whether its knots span a plane.
 *
 * Throws unless the contour is closed, C0-connected and the tolerance positive.
 */
export function tessellateContour64(
  primitive: IAutoMovieCubicBezierCurve64,
  toleranceMm: number,
  maxLeaves: number = MAX_CONTOUR_LEAVES,
): IContourTessellation64 {
  const period: number = assertCurve64(primitive);
  if (!primitive.closed || toleranceMm <= 0 || toleranceMm === Infinity)
    throw new Error(
      "Closed cubic and positive physical chord tolerance required",
    );
  if (!Number.isSafeInteger(maxLeaves) || maxLeaves < 1)
    throw new Error("Closed boundary representation reached leaf subdivision budget");
  if (
    primitive.spans.some(
      (span: AutoMovieCubicBezierControls3, i: number): boolean =>
        span[3].some(
          (x: number, k: number): boolean =>
            x !== primitive.spans[(i + 1) % primitive.spans.length][0][k],
        ),
    )
  )
    throw new Error(
      "A closed contour requires exact C0-connected source spans",
    );
  let leaves: IAutoMovieContourLoftCurves64.ILeaf[] = [];
  let phase: number = 0;
  primitive.spans.forEach(
    (span: AutoMovieCubicBezierControls3, i: number): void => {
      const remaining: number = maxLeaves - leaves.length;
      if (remaining < 1)
        throw new Error(
          "Closed boundary representation reached leaf subdivision budget",
        );
      const width: number = primitive.phaseIntervals[i]!;
      for (const leaf of partition(
        {
          net: span.map(
            (p: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple =>
              clone(p),
          ),
          original: span,
          path: 0,
          start: phase,
          end: phase + width,
          depth: 0,
        },
        toleranceMm,
        remaining,
      ))
        leaves.push(leaf);
      phase += width;
    },
  );
  leaves = keepMovingLeaves(leaves);
  let area: boolean = hasArea(
    leaves.map(
      (leaf: IAutoMovieContourLoftCurves64.ILeaf): AutoMovieVector3Tuple =>
        controls(leaf)[0]!,
    ),
  );
  if (!area) {
    area = restoreContourArea(leaves, toleranceMm, maxLeaves);
    // A half can round to one place although its leaf moves.
    if (area) leaves = keepMovingLeaves(leaves);
  }
  return {
    knots: leaves.map(
      (
        leaf: IAutoMovieContourLoftCurves64.ILeaf,
      ): IAutoMovieContourLoftCurves64.IKnot => ({
        p: clone(controls(leaf)[0]!),
        phase: leaf.start,
        // The leaf keeps its net, so no consumer rebuilds it.
        leaf,
      }),
    ),
    period,
    area,
  };
}
