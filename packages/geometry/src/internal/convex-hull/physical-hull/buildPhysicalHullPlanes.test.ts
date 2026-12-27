import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieVector3 } from "@automovie/interface";

import { buildPhysicalHullPlanes } from "../../../operations/AutoMovieGeometryConvexHullOperations";
import { powerOfTwo } from "../../binary64/binary64Operations/powerOfTwo";

function box(size: number): IAutoMovieVector3[] {
  const points: IAutoMovieVector3[] = [];
  for (const x of [-size, size])
    for (const y of [-size, size])
      for (const z of [-size, size]) points.push({ x, y, z });
  return points;
}

test("the six half-spaces of a box keep their input units across scales", (): void => {
  for (const scale of [powerOfTwo(-400), 1 / 1024, 1, 1024, powerOfTwo(400)]) {
    const points: IAutoMovieVector3[] = box(scale);
    points.push(points[0]!, { x: 0, y: scale, z: 0 });
    const planes = buildPhysicalHullPlanes(points);
    const normals: Set<string> = new Set();
    for (const { normal: { x, y, z }, offset } of planes) {
      assert.equal(offset, scale);
      normals.add([x, y, z].join());
    }
    assert.deepEqual(normals, new Set([
      "1,0,0", "-1,0,0", "0,1,0", "0,-1,0", "0,0,1", "0,0,-1",
    ]));
  }
});

test("a line, a flat square and coincident points enclose no volume", (): void => {
  const points: IAutoMovieVector3[] = box(1).slice(0, 4);
  for (const count of [0, 1, 2, 4]) {
    const part: IAutoMovieVector3[] = points.slice(0, count);
    assert.deepEqual(buildPhysicalHullPlanes([...part, ...part, ...part, ...part]), []);
  }
});

test("the tip between sampled directions remains on the hull as interior points double", (): void => {
  // With 1024 equally spaced heights at band centres the horizontal part
  // is at least sqrt(2047) / 1024. A box corner then beats this tip.
  const height: number = 1 + 1 / 64;
  for (const count of [1024, 1025, 2050]) {
    let reads: number = 0;
    const points: IAutoMovieVector3[] = box(1);
    while (points.length < count - 1)
      points.push({
        get x(): number {
          ++reads;
          return 0;
        },
        y: 0,
        z: 0,
      });
    points.push({ x: 0, y: height, z: 0 });
    const planes = buildPhysicalHullPlanes(points);
    // One reach scan, then one copy into the hull's coordinate arrays.
    assert.equal(reads, 2 * (count - 9));
    let exit: number = Infinity;
    for (const { normal, offset } of planes)
      if (normal.y > 0) exit = Math.min(exit, offset / normal.y);
    assert.equal(exit, height);
  }
});
