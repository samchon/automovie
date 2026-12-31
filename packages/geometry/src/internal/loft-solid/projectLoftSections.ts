import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { adjacentFloat64 } from "../binary64/binary64Operations/adjacentFloat64";
import { upperSum } from "../shape-separation/upperSum";
import type { ILoftComposition } from "./ILoftComposition";
import type { ILoftFrame } from "./ILoftFrame";
import type { ILoftProjection } from "./ILoftProjection";
import { enterLoftFrame } from "./enterLoftFrame";
import { projectLoftCell } from "./projectLoftCell";

/**
 * Sweep a line through the unsplit cells between sampled cubic sections.
 *
 * The two transverse equations of a ruled cell are A + Bu + (C + Du)v = 0.
 * Eliminating v gives a quadratic, so even a returning cell can supply two
 * crossings. The section grid provides branch intervals, never the final
 * distance or normal. Those come from the rounded composition.
 */
export function projectLoftSections(
  tree: ILoftComposition,
  view: ILoftFrame | null,
  origin: AutoMovieVector3Tuple,
  axis: AutoMovieVector3Tuple,
): ILoftProjection {
  type Point = AutoMovieVector3Tuple;
  type Boundary = ILoftProjection.IBoundary;
  const turn = (frame: ILoftFrame | null, d: Point): Point => {
    if (!frame) return d;
    const dot = (a: Point): number => a[0] * d[0] + a[1] * d[1] + a[2] * d[2];
    return [dot(frame.axes[0]), dot(frame.axes[1]), dot(frame.axes[2])];
  };
  const base: Point = enterLoftFrame(view, ...origin);
  const direction: Point = turn(view, axis);
  let ambiguous: boolean = false;
  const box: Float64Array = new Float64Array(6);
  const values: number[] = [];
  const hits: Boundary[] = [];
  const empty: Boundary[] = [];

  const project = ({ solid, frame, name }: ILoftComposition.IPart): Boundary[] => {
    const { sections, positions, bounds, nodes } = solid;
    if (!sections) throw new RangeError("Projection requires the unsplit loft sections.");
    const p: Point = frame ? enterLoftFrame(frame, ...base) : base;
    const d: Point = turn(frame, direction);
    let k: number = 0;
    if (Math.abs(d[1]) > Math.abs(d[k]!)) k = 1;
    if (Math.abs(d[2]) > Math.abs(d[k]!)) k = 2;
    const depth: number = d[k]!;
    if (depth === 0) throw new RangeError("A projection line needs a direction.");
    hits.length = 0;
    const emit = (t: number, exit: boolean): void => {
      hits.push({ t, exit: solid.reversed ? !exit : exit, part: name, cut: false });
    };
    // A line can miss every cell in a leaf even though it meets the leaf.
    // With a positive divisor, upperSum bounds the numerator independently.
    const upper = (end: number, start: number, divisor: number): number => {
      const quotient: number = upperSum(end, -start) / divisor;
      if (quotient >= Number.MAX_VALUE) return Infinity;
      if (quotient === -Infinity) return -Number.MAX_VALUE;
      return adjacentFloat64(quotient, true);
    };
    // Children inherit the interval clipped by the parent. An unchanged
    // face would give the very same rounded endpoint. A negative node is
    // the box of the current cell, whose corners also feed the exact solve.
    const visit = (node: number, parent: number, lo: number, hi: number): void => {
      const source: Float64Array = node < 0 ? box : bounds;
      const offset: number = node < 0 ? 0 : 6 * node;
      for (let i: number = 0; i < 3; ++i) {
        const start: number = source[offset + i]!;
        const end: number = source[offset + i + 3]!;
        const v: number = d[i]!;
        if (v === 0) {
          if (p[i]! < start || p[i]! > end) return;
        } else {
          if (parent < 0 || start !== bounds[parent + i]) {
            if (v > 0) lo = Math.max(lo, -upper(p[i]!, start, v));
            else hi = Math.min(hi, upper(p[i]!, start, -v));
            if (lo > hi) return;
          }
          if (parent < 0 || end !== bounds[parent + i + 3]) {
            if (v > 0) hi = Math.min(hi, upper(end, p[i]!, v));
            else lo = Math.max(lo, -upper(end, p[i]!, -v));
            if (lo > hi) return;
          }
        }
      }
      if (node < 0) {
        if (!projectLoftCell(values, k, emit)) ambiguous = true;
        return;
      }
      if (node === 0) {
        for (let i: number = 0; i < 3; ++i) {
          values[i] = p[i]!;
          values[3 + i] = d[i]!;
        }
      }
      const first: number = nodes[2 * node]!;
      const second: number = nodes[2 * node + 1]!;
      if (second < 0) {
        for (let slot: number = 4 * first; slot < 4 * (first - second); slot += 4) {
          if (sections[slot]! < 0) continue;
          for (let j: number = 0; j < 4; ++j) {
            const from: number = 3 * sections[slot + j]!;
            for (let i: number = 0; i < 3; ++i) values[6 + 3 * j + i] = positions[from + i]!;
          }
          for (let i: number = 0; i < 3; ++i) {
            const a: number = values[6 + i]!;
            const b: number = values[9 + i]!;
            const c: number = values[12 + i]!;
            const e: number = values[15 + i]!;
            box[i] = Math.min(a, b, c, e);
            box[i + 3] = Math.max(a, b, c, e);
          }
          visit(-1, offset, lo, hi);
        }
      } else if (second > 0) {
        visit(first, offset, lo, hi);
        visit(second, offset, lo, hi);
      }
    };
    visit(0, -1, -Infinity, Infinity);
    if (!hits.length) return empty;
    hits.sort((a, b) => a.t - b.t);
    const output: Boundary[] = [];
    let winding: number = 0;
    for (let i: number = 0; i < hits.length;) {
      const start: number = i;
      const hit: Boundary = hits[i]!;
      const before: number = winding;
      do {
        winding += hits[i++]!.exit ? -1 : 1;
      } while (i < hits.length && hits[i]!.t === hit.t);
      // Incident ownership already resolves a regular shared edge. Two
      // transitions left at one representable depth in the same operand
      // can hide a thin interval. Retain the grouped sweep and request the field.
      if (i - start > 1) ambiguous = true;
      if (winding < 0) {
        // An isolated exit cannot consume the entry of a later closed interval.
        ambiguous = true;
        winding = 0;
      } else if (winding > 1) ambiguous = true;
      if ((before > 0) !== (winding > 0)) output.push({ ...hit, exit: winding === 0 });
    }
    if (winding !== 0) {
      ambiguous = true;
      // Keep the completed pairs for ordered union and subtraction.
      if (output.length % 2 !== 0) output.pop();
    }
    return output;
  };

  // Sweep both lists simultaneously. Equal-depth transitions are atomic.
  // Nested subtraction reverses a cutter once per negative occurrence.
  const combine = (left: Boundary[], right: Boundary[], subtract: boolean): Boundary[] => {
    if (right.length === 0 || (subtract && left.length === 0)) return left;
    if (left.length === 0) return right;
    const result: Boundary[] = [];
    let i: number = 0;
    let j: number = 0;
    let material: boolean = false;
    while (i < left.length || j < right.length) {
      const a: Boundary | undefined = left[i];
      const b: Boundary | undefined = right[j];
      const fromLeft: boolean = !b || (!!a && a.t <= b.t);
      const boundary: Boundary = fromLeft ? a! : b!;
      if (a?.t === boundary.t) ++i;
      if (b?.t === boundary.t) ++j;
      const inside: boolean = subtract ? !!(i & 1) && !(j & 1) : !!((i | j) & 1);
      if (inside === material) continue;
      result.push({ ...boundary, exit: material, cut: subtract && !fromLeft ? !boundary.cut : boundary.cut });
      material = inside;
    }
    return result;
  };
  const sweep = (node: ILoftComposition): Boundary[] => {
    if (node.type === "part") return project(node);
    let result: Boundary[] = [];
    for (let i: number = 0; i < node.children.length; ++i) {
      if (i && node.type === "difference" && result.length === 0) break;
      result = combine(result, sweep(node.children[i]!), i > 0 && node.type === "difference");
    }
    return result;
  };
  const boundaries: Boundary[] = sweep(tree);
  return { boundaries, ambiguous };
}
