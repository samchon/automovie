import type { IAutoMovieVector2 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import {
  toMotionKeyFraction,
  type IMotionKeyFraction,
} from "../exact-polynomials/motionKeyFraction";
import type { IRegionEdge } from "./IRegionEdge";
import type { IRegionPoint } from "./IRegionPoint";
import { regionPoint } from "./regionPoint";
import { regionTurn } from "./regionTurn";
import { selectRegionEdges } from "./selectRegionEdges";
import { splitRegionEdges } from "./splitRegionEdges";

const at = ({ x, y }: IAutoMovieVector2): IRegionPoint =>
  regionPoint(toMotionKeyFraction(x), toMotionKeyFraction(y));

/** Edges of a closed ring. */
function ring(corners: readonly IRegionPoint[], region: number): IRegionEdge[] {
  return corners.map((from, i) => ({
    from,
    to: corners[(i + 1) % corners.length]!,
    region,
  }));
}

/** A round ring whose exact coordinates count how often they are read. */
function round(centre: number, region: number, read: () => void): IRegionEdge[] {
  const corners: IRegionPoint[] = Array.from({ length: 48 }, (_, i) => {
    const turn: number = ((i + 0.5) * Math.PI) / 24;
    const point: IRegionPoint = at({
      x: centre + cosBinary64(turn),
      y: sinBinary64(turn),
    });
    return {
      ...point,
      get x(): IMotionKeyFraction {
        read();
        return point.x;
      },
      get y(): IMotionKeyFraction {
        read();
        return point.y;
      },
    };
  });
  return ring(corners, region);
}

describe("splitRegionEdges", () => {
  test("works out no fraction for outlines that lie apart", () => {
    let reads: number = 0;
    const count = (): void => void ++reads;
    const edges: IRegionEdge[] = [...round(0, 0, count), ...round(10, 1, count)];
    assert.deepEqual(splitRegionEdges(edges), edges);
    // The comparison above reads every coordinate itself.
    reads = 0;
    splitRegionEdges(edges);
    assert.equal(reads, 0);
  });

  test("splits both edges where they cross, touch and overlap", () => {
    const [a, b, c, d, e, f] = [
      { x: 0, y: 0 }, { x: 4, y: 0 }, { x: 1, y: -1 }, { x: 1, y: 1 }, { x: 3, y: 0 }, { x: 6, y: 0 },
    ].map(at) as [IRegionPoint, IRegionPoint, IRegionPoint, IRegionPoint, IRegionPoint, IRegionPoint];
    const split = splitRegionEdges([
      { from: b, to: a, region: 0 },
      { from: c, to: d, region: 1 },
      { from: e, to: f, region: 2 },
    ]).map(({ from, to, region }) => [from.near.x, from.near.y, to.near.x, to.near.y, region]);
    assert.deepEqual(split, [
      [4, 0, 3, 0, 0], [3, 0, 1, 0, 0], [1, 0, 0, 0, 0],
      [1, -1, 1, 0, 1], [1, 0, 1, 1, 1],
      [3, 0, 4, 0, 2], [4, 0, 6, 0, 2],
    ]);
  });
});

test("the side of a point is exact where rounding cannot tell it", () => {
  // The line runs through the origin along (1, 1 + 2^-52); a third of it is no binary number.
  const [from, to]: [IRegionPoint, IRegionPoint] = [at({ x: 0, y: 0 }), at({ x: 1, y: 1 + Number.EPSILON })];
  const third = (over: bigint): IRegionPoint =>
    regionPoint(
      { numerator: 1n, denominator: 3n },
      { numerator: (1n << 52n) + 1n + over, denominator: 3n << 52n },
    );
  assert.deepEqual([-1n, 0n, 1n].map((over) => regionTurn(from, to, third(over))), [-1, 0, 1]);
});

test("the ray of an edge reads no fraction of outlines that it passes clearly", () => {
  let reads: number = 0;
  const edges: IRegionEdge[] = [...round(0, 0, () => ++reads), ...round(10, 1, () => ++reads)];
  // The middle of each edge is exact and reads its own two ends.
  const kept: IRegionEdge[] = selectRegionEdges(edges, 2, ([one, two]) => one! + two! > 0);
  assert.equal(kept.length, edges.length);
  assert.ok(reads <= 8 * edges.length, `${reads} reads for ${edges.length} edges`);
});
