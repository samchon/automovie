import type { IAutoMoviePhysicalShape, IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { createRandom } from "../counter-random/createRandom";
import { createSeparation } from "./createSeparation";
import { createSeparationWorkspace } from "./createSeparationWorkspace";
import { prepareSeparationCore } from "./prepareSeparationCore";
import { refineCoreGap } from "./refineCoreGap";
import { roundSeparationGrid } from "./roundSeparationGrid";
import { separateCores } from "./separateCores";

test("the error of a rounded gap reaches the exact gap of the same placements, apart and inside", () => {
  const random = createRandom("5eed0f5e9a4a7e00");
  let drawn = 0;
  const between = (low: number, high: number): number => low + (high - low) * random.float(drawn++);
  const point = (size: number): IAutoMovieVector3 =>
    ({ x: between(-size, size), y: between(-size, size), z: between(-size, size) });
  const turn = (): IAutoMovieQuaternion =>
    AutoMovieGeometryQuaternion.prepareAxisAngle({ x: 0.6, y: 0, z: 0.8 })(between(-180, 180));
  const kinds: readonly (() => IAutoMoviePhysicalShape)[] = [
    () => ({ ...common(), kind: "capsule", halfLength: between(0.1, 0.5), radius: between(0.01, 0.1) }),
    () => ({ ...common(), kind: "box", halfExtents: { x: between(0.1, 0.5), y: between(0.1, 0.5), z: between(0.1, 0.5) } }),
    () => ({ ...common(), kind: "hull", points: Array.from({ length: 10 }, () => point(0.4)) }),
  ];
  // The corners stand off the solid's own origin, so its turn is rounded too.
  function common() {
    return { id: "solid", material: "stone", transform: { position: point(0.5), rotation: turn() } };
  }
  const placed = (size: number): Float64Array => {
    const p = point(size), q = turn();
    return Float64Array.of(p.x, p.y, p.z, q.x, q.y, q.z, q.w);
  };
  const seen = { apart: 0, inside: 0, off: 0 };
  for (let round = 0; round < 24; ++round)
    for (const [i, one] of kinds.entries()) for (const other of kinds.slice(i)) {
      const a = prepareSeparationCore(one()), b = prepareSeparationCore(other());
      const first = placed(0.6), second = placed(0.6);
      const work = createSeparationWorkspace([a, b]), out = createSeparation();
      assert.ok(separateCores(a, first, 0, b, second, 0, Infinity, work, out));
      if (work.certified) {
        assert.deepEqual([work.under, work.over], [0, 0]);
        continue;
      }
      const { distance } = out, { under, over } = work;
      const exact = { near: 0, far: 0, distance: 0 };
      roundSeparationGrid(refineCoreGap(a, first, 0, b, second, 0), exact, Infinity);
      assert.ok(distance - under <= exact.far && exact.near <= distance + over,
        `${distance} - ${under} + ${over} misses ${exact.near}`);
      // The bound stays far below what a tolerance on metres can ask for.
      assert.ok(under < 1e-11 && over < 1e-8, `${distance} - ${under} + ${over}`);
      ++seen[distance > 0 ? "apart" : "inside"];
      if (distance < exact.near || distance > exact.far) ++seen.off;
    }
  // Without the error most of these readings would claim a gap that is not there.
  assert.ok(seen.apart > 20 && seen.inside > 20 && seen.off > 20, JSON.stringify(seen));
});

test("a certified gap carries no error, and a scale beyond the search has an exact one", () => {
  const cube = (half: number): IAutoMoviePhysicalShape => ({
    id: "cube", material: "stone", kind: "box", halfExtents: { x: half, y: half, z: half },
    transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  });
  for (const unit of [1, 2 ** -300, 2 ** 300]) {
    const a = prepareSeparationCore(cube(unit)), work = createSeparationWorkspace([a, a]), out = createSeparation();
    const place = (y: number): Float64Array => Float64Array.of(0, y * unit, 0, 0, 0, 0, 1);
    // Taking the places from each other loses the offset of the first one.
    const gap = (0.125 - 2 ** -56) * unit;
    assert.ok(separateCores(a, place(2 ** -56), 0, a, place(2.125), 0, Infinity, work, out));
    assert.equal(work.certified, unit !== 1);
    if (work.certified) assert.deepEqual(work.sphere, { near: gap, far: gap, distance: gap });
    else assert.ok(out.distance - work.under <= gap && gap <= out.distance + work.over);
    assert.ok(separateCores(a, place(0), 0, a, place(2.125), 0, 0.125 * unit * 2, work, out));
    // A limit equal to the gap is decided exactly.
    assert.equal(separateCores(a, place(0), 0, a, place(2.125), 0, 0.125 * unit, work, out), false);
    assert.ok(separateCores(a, place(2 ** -56), 0, a, place(2.125), 0, 0.125 * unit, work, out));
    assert.ok(work.certified && work.under === 0 && work.over === 0);
  }
});
