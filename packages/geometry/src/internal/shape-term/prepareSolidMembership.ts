import type { IAutoMovieSolidCombination as Solid } from "@automovie/interface";

import { partitionMeshOrdinals } from "../spatial-search/partitionMeshOrdinals";
import type { ISolidRegion } from "./ISolidRegion";

type Test = Solid.IReader["contains"];

/** Median splits on the widest spread of cell centres. Both children own ties. */
export function prepareSolidMembership(regions: readonly ISolidRegion[]): Test {
  // Number ordinals cannot wrap in the signed selection buffer.
  if (regions.length > 0x80000000) {
    const half = Math.floor(regions.length / 2);
    const left = prepareSolidMembership(regions.slice(0, half));
    const right = prepareSolidMembership(regions.slice(half));
    return (point) => left(point) || right(point);
  }
  const order = new Int32Array(regions.length);
  for (let i = 0; i < order.length; ++i) order[i] = i;
  const test = build(0, order.length);
  return (point) => point.every(Number.isFinite) && test(point);

  function centre(i: number, axis: number): number {
    const region = regions[i]!;
    return region.min[axis]! / 2 + region.max[axis]! / 2;
  }

  function build(start: number, end: number): Test {
    if (end - start === 1) return regions[order[start]!]!.contains;
    let axis = 0, widest = -1;
    for (let d = 0; d < 3; ++d) {
      let lo = Infinity, hi = -Infinity;
      for (let i = start; i < end; ++i) {
        const value = centre(order[i]!, d);
        lo = Math.min(lo, value);
        hi = Math.max(hi, value);
      }
      if (hi - lo > widest) {
        widest = hi - lo;
        axis = d;
      }
    }
    const mid = Math.floor((start + end) / 2);
    partitionMeshOrdinals(order, mid, start, end - 1,
      (a, b) => centre(a, axis) - centre(b, axis) || a - b);
    let leftHigh = -Infinity, rightLow = Infinity;
    for (let i = start; i < mid; ++i) leftHigh = Math.max(leftHigh, regions[order[i]!]!.max[axis]!);
    for (let i = mid; i < end; ++i) rightLow = Math.min(rightLow, regions[order[i]!]!.min[axis]!);
    const left = build(start, mid), right = build(mid, end);
    return (point) => {
      const value = point[axis]!;
      return (value <= leftHigh && left(point)) || (value >= rightLow && right(point));
    };
  }
}
