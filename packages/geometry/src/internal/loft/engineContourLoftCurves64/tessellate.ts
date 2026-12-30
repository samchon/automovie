import type {
  AutoMovieBernsteinPolynomial64,
  AutoMovieCubicBezierControls3,
  AutoMovieVector3Tuple,
  IAutoMovieCubicBezierCurve64,
} from "@automovie/interface";

import { AutoMovieGeometryBernsteinSubdivision64 } from "../../../geometry/curve/AutoMovieGeometryBernsteinSubdivision64";
import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import { assertCurve64 } from "../../curve/engineCurve/assertCurve64";
import { clone } from "../../curve/engineCurveMath64/clone";
import { controls } from "./controls";
import { hasArea } from "./hasArea";
import { partition } from "./partition";

/** Default leaf budget across a full closed contour tessellation. */
const MAX_CONTOUR_LEAVES: number = 16_384;

/**
 * Tessellate a closed cubic Bézier contour into phase-tagged knots.
 *
 * Throws unless the contour is closed, C0-connected and the tolerance positive.
 */
export function tessellate(
  primitive: IAutoMovieCubicBezierCurve64,
  toleranceMm: number,
  maxLeaves: number = MAX_CONTOUR_LEAVES,
): IAutoMovieContourLoftCurves64.IKnot[] {
  assertCurve64(primitive);
  if (!primitive.closed || !(toleranceMm > 0 && toleranceMm < Infinity))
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
  const moving: typeof leaves = leaves.filter(
    (leaf: IAutoMovieContourLoftCurves64.ILeaf): boolean => {
      const net: AutoMovieVector3Tuple[] = controls(leaf);
      const first: AutoMovieVector3Tuple = net[0]!;
      return net.some(
        (point: AutoMovieVector3Tuple): boolean =>
          point[0] !== first[0] || point[1] !== first[1] || point[2] !== first[2],
      );
    },
  );
  leaves = moving.length ? moving : leaves.slice(0, 1);
  for (;;) {
    const starts: AutoMovieVector3Tuple[] = leaves.map(
      (leaf: IAutoMovieContourLoftCurves64.ILeaf): AutoMovieVector3Tuple =>
        controls(leaf)[0]!,
    );
    if (hasArea(starts)) break;
    const origin: AutoMovieVector3Tuple = starts[0]!;
    const endpoint: AutoMovieVector3Tuple | undefined = starts.find(
      (p: AutoMovieVector3Tuple): boolean =>
        p.some((x: number, k: number): boolean => x !== origin[k]),
    );
    const at: number = leaves.findIndex((leaf) =>
      controls(leaf).some((p) => endpoint === undefined
        ? p.some((x, k) => x !== origin[k])
        : hasArea([origin, endpoint, p])),
    );
    if (at < 0) break; // The source control hull itself has no transverse extent.
    const leaf: (typeof leaves)[number] = leaves[at];
    const mid: number = (leaf.start + leaf.end) / 2;
    if (leaf.depth >= 30)
      throw new Error(
        "Closed boundary representation reached numeric subdivision limit",
      );
    if (mid <= leaf.start || mid >= leaf.end)
      throw new Error(
        "Closed boundary representation subdivision phase is unresolved",
      );
    if (leaves.length >= maxLeaves)
      throw new Error(
        "Closed boundary representation reached leaf subdivision budget",
      );
    const halves: [
      AutoMovieBernsteinPolynomial64,
      AutoMovieBernsteinPolynomial64,
    ] = AutoMovieGeometryBernsteinSubdivision64.split(controls(leaf), 0.5);
    const remainingForFirst: number = maxLeaves - (leaves.length - 1) - 1;
    const firstHalf: IAutoMovieContourLoftCurves64.ILeaf[] = partition(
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
      remainingForFirst,
    );
    const remainingForSecond: number = maxLeaves - (leaves.length - 1) - firstHalf.length;
    if (remainingForSecond < 1)
      throw new Error(
        "Closed boundary representation reached leaf subdivision budget",
      );
    const secondHalf: IAutoMovieContourLoftCurves64.ILeaf[] = partition(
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
      remainingForSecond,
    );
    const replacement: IAutoMovieContourLoftCurves64.ILeaf[] = [
      ...firstHalf,
      ...secondHalf,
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
      p: clone(controls(leaf)[0]),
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
