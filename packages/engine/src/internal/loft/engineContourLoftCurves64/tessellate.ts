import type { AutoMovieBernsteinPolynomial64, AutoMovieCubicBezierControls3, AutoMovieVector3Tuple, IAutoMovieContourLoftCurves64, IAutoMovieCubicBezierCurve64 } from "@automovie/interface";
import { AutoMovieEngineBernsteinSubdivision64 } from "../../../geometry/AutoMovieEngineBernsteinSubdivision64";
import { AutoMovieEngineCurve } from "../../../geometry/AutoMovieEngineCurve";
import { AutoMovieEngineCurveMath64 } from "../../../geometry/AutoMovieEngineCurveMath64";
import { subtractContourLoftVector } from "../AutoMovieContourLoftCurves64Data";

import { controls } from "./controls";
import { partition } from "./partition";
import { hasArea } from "./hasArea";

/**
 * Tessellate a closed cubic Bézier contour into phase-tagged knots.
 *
 * Throws unless the contour is closed, C0-connected and the tolerance positive.
 */
export function tessellate(
  primitive: IAutoMovieCubicBezierCurve64,
  toleranceMm: number,
): IAutoMovieContourLoftCurves64.IKnot[] {
  AutoMovieEngineCurve.assertCurve64(primitive);
  if (!primitive.closed || toleranceMm <= 0)
    throw new Error(
      "Closed cubic and positive physical chord tolerance required",
    );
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
      const width: number = primitive.phaseIntervals[i]!;
      for (const leaf of partition(
        {
          net: span.map(
            (p: Readonly<AutoMovieVector3Tuple>): AutoMovieVector3Tuple =>
              AutoMovieEngineCurveMath64.clone(p),
          ),
          original: span,
          path: 0,
          start: phase,
          end: phase + width,
          depth: 0,
        },
        toleranceMm,
      ))
        leaves.push(leaf);
      phase += width;
    },
  );
  const moving: typeof leaves = leaves.filter(
    (leaf: IAutoMovieContourLoftCurves64.ILeaf): boolean =>
      !controls(leaf).every((p: AutoMovieVector3Tuple): boolean =>
        p.every(
          (x: number, k: number): boolean => x === controls(leaf)[0][k],
        ),
      ),
  );
  leaves = moving.length ? moving : leaves.slice(0, 1);
  while (
    !hasArea(
      leaves.map(
        (leaf: IAutoMovieContourLoftCurves64.ILeaf): AutoMovieVector3Tuple =>
          controls(leaf)[0],
      ),
    )
  ) {
    const origin: AutoMovieVector3Tuple = controls(leaves[0])[0];
    const endpoint: AutoMovieVector3Tuple | undefined = leaves
      .map(
        (leaf: IAutoMovieContourLoftCurves64.ILeaf): AutoMovieVector3Tuple =>
          controls(leaf)[0],
      )
      .find((p: AutoMovieVector3Tuple): boolean =>
        p.some((x: number, k: number): boolean => x !== origin[k]),
      );
    const axis: AutoMovieVector3Tuple | undefined =
      endpoint === undefined
        ? undefined
        : subtractContourLoftVector(endpoint, origin);
    const at: number = leaves.findIndex(
      (leaf: IAutoMovieContourLoftCurves64.ILeaf): boolean =>
        controls(leaf).some((p: AutoMovieVector3Tuple): boolean => {
          if (axis === undefined)
            return p.some((x: number, k: number): boolean => x !== origin[k]);
          const q: AutoMovieVector3Tuple =
            subtractContourLoftVector(p, origin);
          return [
            axis[1] * q[2] - axis[2] * q[1],
            axis[2] * q[0] - axis[0] * q[2],
            axis[0] * q[1] - axis[1] * q[0],
          ].some((x: number): boolean => x !== 0);
        }),
    );
    if (at < 0) break; // The source control hull itself has no transverse extent.
    const leaf: (typeof leaves)[number] = leaves[at];
    const mid: number = (leaf.start + leaf.end) / 2;
    if (leaf.depth >= 30 || mid <= leaf.start || mid >= leaf.end)
      throw new Error(
        "Closed boundary representation reached numeric subdivision limit",
      );
    const halves: [
      AutoMovieBernsteinPolynomial64,
      AutoMovieBernsteinPolynomial64,
    ] = AutoMovieEngineBernsteinSubdivision64.split(controls(leaf), 0.5);
    const replacement: IAutoMovieContourLoftCurves64.ILeaf[] = [
      ...partition(
        {
          net: halves[0],
          start: leaf.start,
          end: mid,
          depth: leaf.depth + 1,
          ...(leaf.original === undefined
            ? {}
            : { original: leaf.original, path: leaf.path! * 2 }),
        },
        toleranceMm,
      ),
      ...partition(
        {
          net: halves[1],
          start: mid,
          end: leaf.end,
          depth: leaf.depth + 1,
          ...(leaf.original === undefined
            ? {}
            : { original: leaf.original, path: leaf.path! * 2 + 1 }),
        },
        toleranceMm,
      ),
    ];
    leaves = [
      ...leaves.slice(0, at),
      ...replacement,
      ...leaves.slice(at + 1),
    ];
  }
  return leaves.map(
    (
      leaf: IAutoMovieContourLoftCurves64.ILeaf,
    ): IAutoMovieContourLoftCurves64.IKnot => ({
      p: AutoMovieEngineCurveMath64.clone(controls(leaf)[0]),
      phase: leaf.start,
      leaf:
        leaf.original === undefined
          ? leaf
          : {
              original: leaf.original,
              path: leaf.path,
              start: leaf.start,
              end: leaf.end,
              depth: leaf.depth,
            },
    }),
  );
}
