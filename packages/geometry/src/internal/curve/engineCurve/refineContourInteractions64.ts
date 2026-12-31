import { type AutoMovieVector3Tuple } from "@automovie/interface";

import type { IAutoMovieContourLoftCurves64 } from "../../../geometry/curve/IAutoMovieContourLoftCurves64";
import type {
  IAutoMovieRefineContourInteractions64,
} from "../../../geometry/curve/IAutoMovieRefineContourInteractions64";
import type {
  IAutoMovieRefineContourInteractions64Ring,
} from "../../../geometry/curve/IAutoMovieRefineContourInteractions64Ring";
import type { IAutoMovieSplitContourLeaf64 } from "../../../geometry/curve/IAutoMovieSplitContourLeaf64";
import { AutoMovieGeometryContourLoftCurves64 } from "../../../geometry/loft/AutoMovieGeometryContourLoftCurves64";
import { AutoMovieGeometryContourSlit64 } from "../../../geometry/surface/AutoMovieGeometryContourSlit64";
import { hypotBinary64 } from "../../binary64/binary64Operations";
import { orient2d } from "../../binary64/orient2d";
import { clone } from "../engineCurveMath64/clone";
import { encloseChordDistance64 } from "./encloseChordDistance64";
import { prepareChordContacts64 } from "./prepareChordContacts64";
import { splitContourLeaf64 } from "./splitContourLeaf64";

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
  /** Prepare the split of the leaf at a ring's point, unless that cannot change its chord. */
  function prepareSplit(
    ring: R,
    at: number,
    source: IAutoMovieContourLoftCurves64.ILeaf | undefined,
  ): ILeafSplit<R> | undefined {
    if (source === undefined || source.depth >= 30) return undefined;
    const mid: number = (source.start + source.end) / 2;
    if (mid <= source.start || mid >= source.end) return undefined;
    const net: AutoMovieVector3Tuple[] =
      AutoMovieGeometryContourLoftCurves64.controls(source);
    const [low, high]: readonly [number, number] = encloseChordDistance64(net);
    if (low > 0) return { ring, at, source, mid, net, low, high };
    if (liesOnChord(net)) return undefined;
    // Off the chord by less than the rounding, or than any binary64 magnitude.
    const distance: number = measureChordDistance(net);
    return distance > 0
      ? { ring, at, source, mid, net, low: distance, high: distance }
      : undefined;
  }
  /** Split a leaf, and tell at which index how many points stand in its place. */
  function refine(
    { ring, at, source, mid, net }: ILeafSplit<R>,
    replaced: (at: number, count: number) => void,
  ): boolean {
    let children: IAutoMovieContourLoftCurves64.ILeaf[];
    try {
      const { before, after }: IAutoMovieSplitContourLeaf64.IResult =
        splitContourLeaf64({ ...source, net }, mid, toleranceMm);
      children = [...before, ...after];
    } catch (failure: unknown) {
      diagnostics.push(
        `Bernstein interaction refinement unresolved: ${failure instanceof Error ? failure.message : String(failure)}`,
      );
      return false;
    }
    for (let ci: number = 0; ci < children.length; ++ci) {
      const childNet: AutoMovieVector3Tuple[] =
        AutoMovieGeometryContourLoftCurves64.controls(children[ci]!);
      const p0: AutoMovieVector3Tuple = childNet[0]!;
      let allEqual: boolean = true;
      for (let pi: number = 1; pi < childNet.length; ++pi) {
        const pt: AutoMovieVector3Tuple = childNet[pi]!;
        if (pt[0] !== p0[0] || pt[1] !== p0[1] || pt[2] !== p0[2]) {
          allEqual = false;
          break;
        }
      }
      if (allEqual) return false;
    }
    const point: AutoMovieVector3Tuple = ring.points[at]!;
    const replacement: AutoMovieVector3Tuple[] = new Array(children.length);
    for (let i: number = 0; i < children.length; ++i) {
      const child: IAutoMovieContourLoftCurves64.ILeaf = children[i]!;
      const p: AutoMovieVector3Tuple =
        i === 0
          ? point
          : clone(AutoMovieGeometryContourLoftCurves64.controls(child)[0]!);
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
        const atA: number =
          a.winding > 0 ? met[0] : (met[0] + 1) % a.points.length;
        const atB: number =
          b.winding > 0 ? met[1] : (met[1] + 1) % b.points.length;
        const leafA: IAutoMovieContourLoftCurves64.ILeaf | undefined = leaf(
          a.points[atA]!,
        );
        const leafB: IAutoMovieContourLoftCurves64.ILeaf | undefined = leaf(
          b.points[atB]!,
        );
        diagnostics.push(
          `Projected chord contact: ${a.id}@${leafA?.start}..${leafA?.end}; ${b.id}@${leafB?.start}..${leafB?.end}; dropped axis ${drop}`,
        );
        const refined: boolean = orderSplits(
          prepareSplit(a, atA, leafA),
          prepareSplit(b, atB, leafB),
        ).some((split: ILeafSplit<R>): boolean =>
          refine(split, (at: number, count: number): void =>
            contacts.split(split.ring, at, count),
          ),
        );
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

/** A leaf that a contact may split, with bounds on its rounded distance from its chord. */
interface ILeafSplit<R extends IAutoMovieRefineContourInteractions64Ring> {
  readonly ring: R;
  readonly at: number;
  readonly source: IAutoMovieContourLoftCurves64.ILeaf;
  readonly mid: number;
  readonly net: AutoMovieVector3Tuple[];
  /** Equal to the upper bound where the distance is measured. */
  readonly low: number;
  readonly high: number;
}

/** Put the leaf farther from its chord first, and the first one on a tie. */
function orderSplits<R extends IAutoMovieRefineContourInteractions64Ring>(
  a: ILeafSplit<R> | undefined,
  b: ILeafSplit<R> | undefined,
): ILeafSplit<R>[] {
  if (a === undefined) return b === undefined ? [] : [b];
  if (b === undefined) return [a];
  if (a.low >= b.high) return [a, b];
  if (a.high < b.low) return [b, a];
  return distanceOf(a) >= distanceOf(b) ? [a, b] : [b, a];

  function distanceOf({ low, high, net }: ILeafSplit<R>): number {
    return low === high ? low : measureChordDistance(net);
  }
}

/** Tell exactly whether both inner controls lie on the finite chord. */
function liesOnChord(net: readonly AutoMovieVector3Tuple[]): boolean {
  const start: AutoMovieVector3Tuple = net[0]!;
  const end: AutoMovieVector3Tuple = net[3]!;
  return [net[1]!, net[2]!].every(
    (control: AutoMovieVector3Tuple): boolean =>
      control.every(
        (value: number, k: number): boolean =>
          value >= Math.min(start[k]!, end[k]!) &&
          value <= Math.max(start[k]!, end[k]!),
      ) && !AutoMovieGeometryContourLoftCurves64.hasArea([start, end, control]),
  );
}

/** Distance of the farther inner control from the finite chord, rounded once. */
function measureChordDistance(net: readonly AutoMovieVector3Tuple[]): number {
  return Math.max(
    AutoMovieGeometryContourSlit64.closest(net[1]!, net[0]!, net[3]!).distance,
    AutoMovieGeometryContourSlit64.closest(net[2]!, net[0]!, net[3]!).distance,
  );
}
