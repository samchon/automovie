import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { IBedEdge } from "./IBedEdge";
import type { IBedVerge } from "./IBedVerge";
import type { IGroundBed } from "./IGroundBed";
import type { IGroundSlope } from "./IGroundSlope";

/**
 * Prepare the slope that runs away from one bed at a constant rate.
 *
 * A cut at a point is the least, over the places of the bed, of their height plus
 * `cut` times the distance to the point less the margin; a fill is the greatest
 * of their height less `fill` times it. That is `linear` of r.earthworks
 * `a8662df` (`r.earthworks.py`), over whose cells `earthworking` takes the
 * extreme, here in closed form over the polygon.
 *
 * With the bed climbing by `g` along an edge, the extreme over the edge lies
 * where the way to the point leans back by `g / sqrt(rate^2 - g^2)`, so over the
 * strip that reaches the edge the verge is a plane climbing by that root away
 * from it. Elsewhere the extreme lies at a corner.
 *
 * @reference [r.earthworks](https://github.com/baharmon/r.earthworks): the linear
 * slope, its principle alone
 * @param side `1` for a cut, `-1` for a fill.
 */
export function prepareBedVerge(
  bed: Pick<IGroundBed, "margin" | "plane">,
  edges: readonly IBedEdge[],
  rate: number,
  side: 1 | -1,
): IBedVerge {
  const { margin, plane }: Pick<IGroundBed, "margin" | "plane"> = bed;
  const sides: readonly IVergeEdge[] = edges.map(
    (edge: IBedEdge): IVergeEdge => {
      const start: IGroundSlope = plane(edge.from.x, edge.from.z);
      // A cut seeks the least height and a fill the greatest, so a fill is the
      // cut of the mirrored bed.
      const along: number = side * (start.x * edge.tx + start.z * edge.tz);
      const away: number = Math.sqrt(rate * rate - along * along);
      return {
        edge,
        height: side * start.value,
        along,
        away,
        lean: along / away,
      };
    },
  );
  function offset({ edge }: IVergeEdge, x: number, z: number): number {
    return (x - edge.from.x) * edge.nx + (z - edge.from.z) * edge.nz;
  }
  /** Where on the edge's line the extreme lies, from its start. */
  function foot(
    { edge, lean }: IVergeEdge,
    x: number,
    z: number,
    h: number,
  ): number {
    return (
      (x - edge.from.x) * edge.tx + (z - edge.from.z) * edge.tz - lean * h
    );
  }
  function slopeOf(height: number, x: number, z: number): IGroundSlope {
    return { value: side * height, x: side * x, z: side * z };
  }
  /** The plane of an edge's strip at a distance from the edge. */
  function strip(at: IVergeEdge, u: number, h: number): IGroundSlope {
    if (h <= margin && margin > 0) return slopeOf(at.height, 0, 0);
    const { edge, along, away, lean }: IVergeEdge = at;
    return slopeOf(
      at.height + along * (u + lean * h) + away * (h - margin),
      along * edge.tx + away * edge.nx,
      along * edge.tz + away * edge.nz,
    );
  }
  function atWithOffsets(
    x: number,
    z: number,
    offsets: readonly number[],
    farthest: number,
    farthestIndex: number,
    outer: boolean = false,
  ): IGroundSlope {
    if (farthest <= 0 && !outer) return plane(x, z);
    if (farthest <= 0) {
      const at: IVergeEdge = sides[farthestIndex]!;
      return strip(at, foot(at, x, z, 0), 0);
    }
    for (let i: number = 0; i < sides.length; ++i) {
      const at: IVergeEdge = sides[i]!;
      const h: number = offsets[i]!;
      if (h <= 0) continue;
      const u: number = foot(at, x, z, h);
      if (u >= 0 && u <= at.edge.length) return strip(at, u, h);
    }
    let best: IGroundSlope | null = null;
    for (const at of sides) {
      const dx: number = x - at.edge.from.x;
      const dz: number = z - at.edge.from.z;
      const distance: number = hypotBinary64(dx, dz);
      const beyond: number = Math.max(0, distance - margin);
      const height: number = at.height + rate * beyond;
      if (best !== null && side * best.value <= height) continue;
      const pull: number = beyond > 0 ? rate / distance : 0;
      best = slopeOf(height, pull * dx, pull * dz);
    }
    return best!;
  }
  return {
    rate,
    atWithOffsets,
    at: (x: number, z: number, outer: boolean = false): IGroundSlope => {
      const offsets: number[] = new Array<number>(sides.length);
      let farthest: number = -Infinity;
      let farthestIndex: number = 0;
      for (let i: number = 0; i < sides.length; ++i) {
        const h: number = offset(sides[i]!, x, z);
        offsets[i] = h;
        if (h > farthest) {
          farthest = h;
          farthestIndex = i;
        }
      }
      return atWithOffsets(x, z, offsets, farthest, farthestIndex, outer);
    },
    plane: (corners: readonly number[]): IGroundSlope | null => {
      const cornerCount: number = corners.length / 2;
      const sideCount: number = sides.length;
      if (margin === 0) {
        // Precompute signed offsets once for all (edge, corner) pairs: O(E) instead of O(E^2).
        const hTable: Float64Array = new Float64Array(sideCount * cornerCount);
        const cornerOutside: Uint8Array = new Uint8Array(cornerCount);
        for (let s: number = 0; s < sideCount; ++s) {
          const edge: IBedEdge = sides[s]!.edge;
          const fx: number = edge.from.x;
          const fz: number = edge.from.z;
          const nx: number = edge.nx;
          const nz: number = edge.nz;
          const row: number = s * cornerCount;
          for (let c: number = 0; c < cornerCount; ++c) {
            const h: number =
              (corners[2 * c]! - fx) * nx + (corners[2 * c + 1]! - fz) * nz;
            hTable[row + c] = h;
            if (h > 0) cornerOutside[c] = 1;
          }
        }
        searchZero: for (let s: number = 0; s < sideCount; ++s) {
          const at: IVergeEdge = sides[s]!;
          const row: number = s * cornerCount;
          let outside: IGroundSlope | null = null;
          for (let c: number = 0; c < cornerCount; ++c) {
            const x: number = corners[2 * c]!;
            const z: number = corners[2 * c + 1]!;
            const h: number = hTable[row + c]!;
            const u: number = foot(at, x, z, h);
            if (u < 0 || u > at.edge.length) continue searchZero;
            if (h > 0) outside = strip(at, u, h);
            else if (cornerOutside[c] !== 0) continue searchZero;
          }
          if (outside !== null) return outside;
        }
        return null;
      }
      search: for (const at of sides) {
        let outside: IGroundSlope | null = null;
        for (let i: number = 0; i < corners.length; i += 2) {
          const x: number = corners[i]!;
          const z: number = corners[i + 1]!;
          const h: number = offset(at, x, z);
          const u: number = foot(at, x, z, h);
          if (u < 0 || u > at.edge.length) continue search;
          if (h > margin) outside = strip(at, u, h);
          else continue search;
        }
        if (outside !== null) return outside;
      }
      return null;
    },
  };
}

/** One edge with the verge that leaves it, heights mirrored for a fill. */
interface IVergeEdge {
  readonly edge: IBedEdge;
  readonly height: number;
  readonly along: number;
  readonly away: number;
  readonly lean: number;
}
