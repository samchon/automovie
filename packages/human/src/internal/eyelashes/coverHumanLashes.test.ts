import assert from "node:assert/strict";
import { test } from "vitest";

import type { IHumanHairStrands } from "../scalp-hair/IHumanHairStrands";
import { bakeHumanHairAtlas } from "../scalp-hair/bakeHumanHairAtlas";
import type { IHumanLashRoot } from "./IHumanLashRoot";
import type { IHumanLashSet } from "./IHumanLashSet";
import { coverHumanLashes } from "./coverHumanLashes";

import { layHumanLashCards } from "./layHumanLashCards";
import { taperHumanLash } from "./taperHumanLash";

test.each([8, 16])("coverHumanLashes packs card UVs without rasterizing the atlas before draw is called for %s lashes", (lashCount): void => {
  const segments: number = 6;
  const points: number = segments + 1;
  const radii = Array.from({ length: lashCount }, (_, i) => lashCount === 8 ? 0.00004 : 0.000025 + i * 0.000002);
  const radiusReads = new Uint32Array(lashCount);
  const paths: Float64Array[] = [];
  let pathReads = 0;
  const roots: IHumanLashRoot[] = Array.from({ length: lashCount }, (_: unknown, i: number): IHumanLashRoot => {
    const path: Float64Array = new Float64Array(3 * points);
    for (let k: number = 0; k < points; ++k) {
      const t: number = k / segments;
      path[3 * k] = 0.002 * i;
      path[3 * k + 1] = 0.004 * t * t;
      path[3 * k + 2] = 0.008 * t;
    }
    paths.push(path);
    const root: IHumanLashRoot = {
      side: "left",
      row: i < lashCount / 2 ? "upper" : "lower",
      order: i % (lashCount / 2),
      corners: [0, 1, 2],
      weights: [1, 0, 0],
      seat: [0.002 * i, 0, 0],
      length: 0.009,
      get radius() {
        ++radiusReads[i]!;
        return radii[i]!;
      },
      get path() {
        ++pathReads;
        return path;
      },
    };
    return root;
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
  const readsBeforeDraw = radiusReads.slice();
  const pathsBeforeDraw = pathReads;
  assert.ok(readsBeforeDraw.every((reads) => reads <= 6));
  assert.ok(covered.uvs.length > 0 && covered.uvs.every((v: number): boolean => v >= 0 && v <= 1));

  // Positive control: requesting the first colour picture builds the strand raster buffers and draws the atlas.
  const picture = covered.draw(null);
  assert.equal(picture.width, 512);
  assert.equal(picture.height, 512);
  const rasterReads = radiusReads.map((count, i) => count - readsBeforeDraw[i]!);
  // A first draw needs the radius once per lash, never again per
  // station. The cards already have the path, even on a first draw.
  const work = { rasterReads: [...rasterReads], paths: pathReads - pathsBeforeDraw };
  // Calling draw a second time reuses the cached strand buffers and layout without re-reading radii.
  const readsAfterFirstDraw = radiusReads.slice();
  const dyed = covered.draw({ share: 0, pigment: [0.2, 0.15, 0.1], white: [1, 1, 1], dye: null });
  assert.deepEqual(radiusReads, readsAfterFirstDraw);
  assert.equal(dyed.shade.length, picture.shade.length);
  assert.ok(dyed.shade.some((value: number, idx: number): boolean => idx % 4 === 3 && value > 0));

  // Compare every texel to a direct bake with an independently
  // materialized taper. There is one copy per strand, so neither
  // a random offset nor a shortening can affect this white atlas.
  const direct: IHumanHairStrands = {
    count: lashCount, points,
    positions: Float64Array.from(paths.flatMap((path) => [...path])),
    tones: new Float32Array(lashCount).fill(1),
    keys: new Uint32Array(lashCount),
    radii: Float32Array.from(radii.flatMap((r) =>
      Array.from({ length: points }, (_, k) => r * taperHumanLash(k / segments)))),
  };
  const beforeReference = pathReads;
  const reference = bakeHumanHairAtlas(
    direct, new Float32Array(3 * lashCount * points).fill(1), new Float32Array(lashCount * points).fill(1),
    layHumanLashCards(roots).map(({ card }) => card), 512, Math.max(...radii),
  );
  assert.ok(picture.shade.every((v, i) => v === reference.shade[i]));
  assert.equal(picture.shade.length, reference.shade.length);
  assert.ok(rasterReads.every((reads) => reads === 1) && beforeReference === pathsBeforeDraw, JSON.stringify(work));
});
