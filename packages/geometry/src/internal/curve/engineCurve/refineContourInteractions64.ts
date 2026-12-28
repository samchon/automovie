import {
  type AutoMovieBernsteinPolynomial64,
  type AutoMovieVector3Tuple,
} from "@automovie/interface";

import { AutoMovieGeometryBernsteinSubdivision64 } from "../../../geometry/curve/AutoMovieGeometryBernsteinSubdivision64";
import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import type {
  IAutoMovieRefineContourInteractions64,
} from "../../../geometry/curve/IAutoMovieRefineContourInteractions64";
import type {
  IAutoMovieRefineContourInteractions64Ring,
} from "../../../geometry/curve/IAutoMovieRefineContourInteractions64Ring";
import { AutoMovieGeometryContourLoftCurves64 } from "../../../geometry/loft/AutoMovieGeometryContourLoftCurves64";
import { AutoMovieGeometryContourSlit64 } from "../../../geometry/surface/AutoMovieGeometryContourSlit64";
import { hypotBinary64 } from "../../binary64/binary64Operations";
import { orient2d } from "../../binary64/orient2d";
import { clone as clone64 } from "../engineCurveMath64/clone";
import { prepareChordContacts64 } from "./prepareChordContacts64";

/** Refine interacting display chords from their Bernstein restrictions. */
export function refineContourInteractions64<
  R extends IAutoMovieRefineContourInteractions64Ring,
>(
  rings: R[],
  selection: number[],
  leaf: (
    point: AutoMovieVector3Tuple,
  ) => IAutoMovieContourLoftCurves64.ILeaf | undefined,
  register: (ring: R, knot: IAutoMovieContourLoftCurves64.IKnot) => void,
  toleranceMm: number,
): IAutoMovieRefineContourInteractions64.IResult {
  const diagnostics: string[] = [];
  let qualified: boolean = true;
  let refinements: number = 0,
    chordPairs: number = 0,
    exactOrientationTests: number = 0;
  if (selection.length < 2)
    return {
      qualified,
      diagnostics,
      refinements,
      chordPairs,
      exactOrientationTests,
    };
  const points: AutoMovieVector3Tuple[] = rings[selection[0]!]!.points;
  const origin: AutoMovieVector3Tuple = points[0]!;
  const ox: number = origin[0],
    oy: number = origin[1],
    oz: number = origin[2];
  let endpoint: AutoMovieVector3Tuple | undefined;
  for (let i: number = 1; i < points.length; ++i) {
    const p: AutoMovieVector3Tuple = points[i]!;
    if (p[0] !== ox || p[1] !== oy || p[2] !== oz) {
      endpoint = p;
      break;
    }
  }
  const ax: number = endpoint![0] - ox,
    ay: number = endpoint![1] - oy,
    az: number = endpoint![2] - oz;
  let nx: number = 0,
    ny: number = 0,
    nz: number = 0;
  let bestNorm: number = 0;
  for (let i: number = 0; i < points.length; ++i) {
    const point: AutoMovieVector3Tuple = points[i]!;
    const px: number = point[0] - ox,
      py: number = point[1] - oy,
      pz: number = point[2] - oz;
    const cx: number = ay * pz - az * py;
    const cy: number = az * px - ax * pz;
    const cz: number = ax * py - ay * px;
    const mag: number = hypotBinary64(cx, cy, cz);
    if (mag > bestNorm) {
      bestNorm = mag;
      nx = cx;
      ny = cy;
      nz = cz;
    }
  }
  const anx: number = Math.abs(nx),
    any: number = Math.abs(ny),
    anz: number = Math.abs(nz);
  const drop: number =
    any > anx ? (anz > any ? 2 : 1) : anz > anx ? 2 : 0;
  const axisX: number = drop === 0 ? 1 : 0;
  const axisY: number = drop === 2 ? 1 : 2;
  const axes: readonly [number, number] = [axisX, axisY];

  /** The exact sign, which only a value within its rounding asks of further digits. */
  function orient(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    c: AutoMovieVector3Tuple,
  ): number {
    exactOrientationTests++;
    return Math.sign(
      orient2d(a[axisX]!, a[axisY]!, b[axisX]!, b[axisY]!, c[axisX]!, c[axisY]!),
    );
  }
  function intersects(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    p: AutoMovieVector3Tuple,
    q: AutoMovieVector3Tuple,
  ): boolean {
    chordPairs++;
    const ax0: number = a[axisX]!,
      bx0: number = b[axisX]!,
      px0: number = p[axisX]!,
      qx0: number = q[axisX]!;
    if (
      (ax0 > bx0 ? ax0 : bx0) < (px0 < qx0 ? px0 : qx0) ||
      (px0 > qx0 ? px0 : qx0) < (ax0 < bx0 ? ax0 : bx0)
    )
      return false;
    const ay0: number = a[axisY]!,
      by0: number = b[axisY]!,
      py0: number = p[axisY]!,
      qy0: number = q[axisY]!;
    if (
      (ay0 > by0 ? ay0 : by0) < (py0 < qy0 ? py0 : qy0) ||
      (py0 > qy0 ? py0 : qy0) < (ay0 < by0 ? ay0 : by0)
    )
      return false;
    return (
      orient(a, b, p) * orient(a, b, q) <= 0 &&
      orient(p, q, a) * orient(p, q, b) <= 0
    );
  }
  function error(point: AutoMovieVector3Tuple): number {
    const source: IAutoMovieContourLoftCurves64.ILeaf | undefined = leaf(point);
    if (source === undefined) return 0;
    const net: AutoMovieVector3Tuple[] =
      AutoMovieGeometryContourLoftCurves64.controls(source);
    return Math.max(
      AutoMovieGeometryContourSlit64.closest(net[1]!, net[0]!, net[3]!).distance,
      AutoMovieGeometryContourSlit64.closest(net[2]!, net[0]!, net[3]!).distance,
    );
  }
  /** Split the leaf at a point, and tell at which index how many points stand in its place. */
  function refine(
    ring: R,
    point: AutoMovieVector3Tuple,
    replaced: (at: number, count: number) => void,
  ): boolean {
    const source: IAutoMovieContourLoftCurves64.ILeaf | undefined = leaf(point);
    if (source === undefined || source.depth >= 30 || error(point) <= 0)
      return false;
    const mid: number = (source.start + source.end) / 2;
    if (mid <= source.start || mid >= source.end) return false;
    let children: IAutoMovieContourLoftCurves64.ILeaf[];
    try {
      const halves: [
        AutoMovieBernsteinPolynomial64,
        AutoMovieBernsteinPolynomial64,
      ] = AutoMovieGeometryBernsteinSubdivision64.split(
        AutoMovieGeometryContourLoftCurves64.controls(source),
        0.5,
      );
      children = [
        ...AutoMovieGeometryContourLoftCurves64.partition(
          {
            net: halves[0],
            start: source.start,
            end: mid,
            depth: source.depth + 1,
          },
          toleranceMm,
        ),
        ...AutoMovieGeometryContourLoftCurves64.partition(
          {
            net: halves[1],
            start: mid,
            end: source.end,
            depth: source.depth + 1,
          },
          toleranceMm,
        ),
      ];
    } catch (failure: unknown) {
      diagnostics.push(
        `Bernstein interaction refinement unresolved: ${failure instanceof Error ? failure.message : String(failure)}`,
      );
      return false;
    }
    for (let ci: number = 0; ci < children.length; ++ci) {
      const net = AutoMovieGeometryContourLoftCurves64.controls(children[ci]!);
      const p0 = net[0]!;
      let allEqual: boolean = true;
      for (let pi: number = 1; pi < net.length; ++pi) {
        const pt = net[pi]!;
        if (pt[0] !== p0[0] || pt[1] !== p0[1] || pt[2] !== p0[2]) {
          allEqual = false;
          break;
        }
      }
      if (allEqual) return false;
    }
    const at: number = ring.points.indexOf(point);
    if (at < 0)
      throw new Error("Interaction refinement lost shared source ownership");
    const replacement: AutoMovieVector3Tuple[] = new Array(children.length);
    for (let i: number = 0; i < children.length; ++i) {
      const child: IAutoMovieContourLoftCurves64.ILeaf = children[i]!;
      const p: AutoMovieVector3Tuple =
        i === 0
          ? point
          : clone64(AutoMovieGeometryContourLoftCurves64.controls(child)[0]!);
      register(ring, { p, phase: child.start, leaf: child });
      replacement[i] = p;
    }
    if (ring.winding <= 0) replacement.reverse();
    ring.points.splice(at, 1, ...replacement);
    replaced(at, replacement.length);
    refinements++;
    diagnostics.push(
      `Bernstein source leaf split: ${ring.id}; interval ${source.start}..${source.end}; depth ${source.depth}; retained children ${children.length}`,
    );
    return true;
  }
  for (let first: number = 0; first < selection.length; first++)
    for (let second: number = first + 1; second < selection.length; second++) {
      const a: R = rings[selection[first]!]!,
        b: R = rings[selection[second]!]!;
      let changes: number = 0;
      const contacts: ReturnType<typeof prepareChordContacts64> =
        prepareChordContacts64(a, b, axes, (i: number, j: number): boolean =>
          intersects(
            a.points[i]!,
            a.points[i + 1 === a.points.length ? 0 : i + 1]!,
            b.points[j]!,
            b.points[j + 1 === b.points.length ? 0 : j + 1]!,
          ),
        );
      for (;;) {
        const met: readonly [number, number] | undefined = contacts.next();
        if (met === undefined) {
          if (changes)
            diagnostics.push(
              `Bernstein interaction separated projected chords: ${a.id}; ${b.id}; refinement steps ${changes}; node counts ${a.points.length},${b.points.length}; dropped axis ${drop}`,
            );
          break;
        }
        const pa: AutoMovieVector3Tuple =
          a.points[
            a.winding > 0 ? met[0] : (met[0] + 1) % a.points.length
          ]!;
        const pb: AutoMovieVector3Tuple =
          b.points[
            b.winding > 0 ? met[1] : (met[1] + 1) % b.points.length
          ]!;
        diagnostics.push(
          `Projected chord contact: ${a.id}@${leaf(pa)?.start}..${leaf(pa)?.end}; ${b.id}@${leaf(pb)?.start}..${leaf(pb)?.end}; dropped axis ${drop}`,
        );
        const onSplit = (ring: R) => (at: number, count: number): void =>
          contacts.split(ring, at, count);
        const aFirst: boolean = error(pa) >= error(pb);
        const refined: boolean = aFirst
          ? refine(a, pa, onSplit(a)) || refine(b, pb, onSplit(b))
          : refine(b, pb, onSplit(b)) || refine(a, pa, onSplit(a));
        if (refined) {
          changes++;
          continue;
        }
        qualified = false;
        diagnostics.push(
          `Source interaction remains unresolved in projected chords: ${a.id}; ${b.id}; refinement steps ${changes}; geometry retained`,
        );
        break;
      }
    }
  return {
    qualified,
    diagnostics,
    refinements,
    chordPairs,
    exactOrientationTests,
  };
}
