import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanLashRoot } from "./IHumanLashRoot";
import type { IHumanLashSet } from "./IHumanLashSet";
import { coverHumanLashes } from "./coverHumanLashes";

test("coverHumanLashes packs card UVs without rasterizing the atlas before draw is called", (): void => {
  const segments: number = 6;
  const points: number = segments + 1;
  const lashCount: number = 8;
  let radiusReads: number = 0;
  const roots: IHumanLashRoot[] = Array.from({ length: lashCount }, (_: unknown, i: number): IHumanLashRoot => {
    const path: Float64Array = new Float64Array(3 * points);
    for (let k: number = 0; k < points; ++k) {
      const t: number = k / segments;
      path[3 * k] = 0.002 * i;
      path[3 * k + 1] = 0.004 * t * t;
      path[3 * k + 2] = 0.008 * t;
    }
    const root: IHumanLashRoot = {
      side: "left",
      row: i < lashCount / 2 ? "upper" : "lower",
      order: i % (lashCount / 2),
      corners: [0, 1, 2],
      weights: [1, 0, 0],
      seat: [0.002 * i, 0, 0],
      length: 0.009,
      radius: 0.00004,
      path,
    };
    return Object.defineProperty({ ...root }, "radius", {
      enumerable: true,
      get(): number {
        ++radiusReads;
        return 0.00004;
      },
    }) as IHumanLashRoot;
  });
  const set: IHumanLashSet = {
    side: "left",
    color: "darkBrown",
    length: 9,
    count: lashCount,
    segments,
    vertices: Uint32Array.from([0, 1, 2]),
    rows: [
      { side: "left", row: "upper", eye: [0, 0, -0.012], span: 0.02, roots: roots.slice(0, lashCount / 2), piercing: [] },
      { side: "left", row: "lower", eye: [0, 0, -0.012], span: 0.02, roots: roots.slice(lashCount / 2), piercing: [] },
    ],
    sample: () => ({ points: new Float64Array(0) }),
  };
  const positions: Float64Array = new Float64Array([0, 0, 0, 0.02, 0, 0, 0, 0.02, 0]);
  const covered = coverHumanLashes(set, positions);

  // Laying cards reads each radius twice and copying each root onto 4 rail strips reads it 4 times;
  // no strand raster buffer or white-atlas draw runs before draw() is requested.
  const readsBeforeDraw: number = radiusReads;
  assert.equal(readsBeforeDraw, 6 * lashCount);
  assert.ok(covered.uvs.length > 0 && covered.uvs.every((v: number): boolean => v >= 0 && v <= 1));

  // Positive control: requesting the first colour picture builds the strand raster buffers and draws the atlas.
  const picture = covered.draw(null);
  assert.equal(picture.width, 512);
  assert.equal(picture.height, 512);
  assert.ok(radiusReads >= readsBeforeDraw + lashCount * (points + 1));
  // Calling draw a second time reuses the cached strand buffers and layout without re-reading radii.
  const readsAfterFirstDraw: number = radiusReads;
  const dyed = covered.draw({ share: 0, pigment: [0.2, 0.15, 0.1], white: [1, 1, 1], dye: null });
  assert.equal(radiusReads, readsAfterFirstDraw);
  assert.equal(dyed.shade.length, picture.shade.length);
  assert.ok(dyed.shade.some((value: number, idx: number): boolean => idx % 4 === 3 && value > 0));
});
