import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { measureHumanLidTurn } from "../eye-rig/measureHumanLidTurn";
import { turnHumanLidRay } from "../eye-rig/turnHumanLidRay";
import type { IHumanHairStrands } from "../scalp-hair/IHumanHairStrands";
import { bakeHumanHairAtlas } from "../scalp-hair/bakeHumanHairAtlas";
import { createHumanHairRandom } from "../scalp-hair/createHumanHairRandom";
import type { IHumanLashRoot } from "./IHumanLashRoot";
import type { IHumanLashSet } from "./IHumanLashSet";
import { coverHumanLashes } from "./coverHumanLashes";

import { layHumanLashCards } from "./layHumanLashCards";
import { placeHumanLashShaft } from "./placeHumanLashShaft";
import { prepareHumanLashCardMesh } from "./prepareHumanLashCardMesh";
import { prepareHumanLashFollicles } from "./prepareHumanLashFollicles";
import { prepareHumanLashMesh } from "./prepareHumanLashMesh";
import { sampleHumanLashShafts } from "./sampleHumanLashShafts";
import { taperHumanLash } from "./taperHumanLash";

test.each([8, 16, 32])("Determine whether inactive lash follicles can skip transforms without shifting random draws among %i sites", (count) => {
  const law = {
    ranks: 3, perMm: 1.5, active: 0.25, length: 0.007,
    diameter: 0.000068, angle: 0.1, angleSpread: 0.2, curl: 0.38,
  };
  for (const skip of [count, count - 1, count]) {
    const random = createHumanHairRandom(527);
    const full = createHumanHairRandom(527);
    let reads = 0;
    let skipped = 0;
    const draw = prepareHumanLashFollicles({
      ...random,
      advance(steps) {
        skipped += steps;
        random.advance(steps);
      },
      next() {
        ++reads;
        return random.next();
      },
    }, law, count + 2);
    const reference = prepareHumanLashFollicles(full, law, count + 2);
    for (let i = 0; i < count + 2; ++i) {
      const expected = reference(i, true);
      assert.ok(expected);
      assert.deepEqual(draw(i, i >= skip), i >= skip ? expected : null);
      assert.equal(random.key(), full.key());
    }
    assert.equal(random.signed(), full.signed());
    assert.equal(reads, 12 * (count + 2 - skip));
    assert.equal(skipped, 12 * skip);
  }
});

test.each([16, 32])("Prepare lid rotations per shaft and share driver independent facial columns for %i points", (n) => {
  const work: number[] = [];
  for (const side of ["left", "right"] as const) {
    const sign = side === "left" ? 1 : -1;
    const coordinates = Float64Array.from({ length: 3 * n }, (_, i) =>
      Math.floor(i / 3) * [0.0001, 0.00002, 0.00003 * sign][i % 3]!);
    let lengths = 0;
    let reads = 0;
    const root: IHumanLashRoot = {
      side, row: "upper", order: 0, length: 0.004, radius: 0.00004,
      corners: [0, 1, 2], weights: [1, 0, 0], seat: [0.012, 0, 0],
      path: new Proxy(coordinates, {
        get(target, key) {
          if (key === "length") ++lengths;
          if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
          return Reflect.get(target, key, target);
        },
      }),
    };
    for (const height of [0.003, 0, -0.004, 0.003]) {
      const now: [number, number, number] = [0.012, height, height * sign];
      const points = new Float64Array(3 * n);
      lengths = 0;
      reads = 0;
      sampleHumanLashShafts([{
        side, row: root.row, roots: [root], span: 0.018, eye: [0, 0, 0], piercing: [],
      }], [...now, 0, 0, 0, 0, 0, 0], { points });
      // The two zero-weight corners still add positive zero in the
      // barycentric sum. At zero height the reflected input contains -0.
      const placed: [number, number, number] = [now[0] + 0, now[1] + 0, now[2] + 0];
      const angle = measureHumanLidTurn(root.seat, placed);
      for (let i = 0; i < coordinates.length; i += 3) {
        const ray = turnHumanLidRay(
          [coordinates[i]!, coordinates[i + 1]!, coordinates[i + 2]!], ...angle,
        );
        for (let axis = 0; axis < 3; ++axis)
          assert.equal(points[i + axis], placed[axis]! + ray[axis]!);
      }
      assert.equal(reads, 3 * n);
      // Exercise the packed writer at a nonzero offset too. The three
      // components of the turn are common to all points on this shaft.
      let components = 0;
      const turn = new Proxy(angle, {
        get(target, key) {
          if (key === "0" || key === "1" || key === "2") ++components;
          return Reflect.get(target, key, target);
        },
      });
      const packed = new Float64Array(3 * n + 6).fill(-1);
      assert.equal(placeHumanLashShaft(coordinates.subarray(0, 0), turn, placed, packed, 3), 3);
      assert.equal(components, 0);
      assert.equal(placeHumanLashShaft(coordinates, turn, placed, packed, 3), 3 + 3 * n);
      assert.deepEqual(packed.subarray(3, 3 + 3 * n), points);
      assert.deepEqual([...packed.slice(0, 3), ...packed.slice(-3)], Array(6).fill(-1));
      work.push(lengths, components / 3);
    }
  }
  assert.ok(work.every((count) => count <= 1), JSON.stringify(work));
});

function lashes(lashCount: number) {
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
  return { set, positions, paths, radii, radiusReads, segments, points, roots, pathReads: () => pathReads };
}

test.each([8, 16])("Read lash rails once while retaining full precision for normals and strip orientation with %i lashes", (count) => {
  const { set, positions, radii } = lashes(count);
  const cards = coverHumanLashes(set, positions);
  const work: number[] = [];
  const expected: number[] = [];
  for (const kind of ["tube", "ribbon", "card"] as const) {
    const mesh = kind === "card" ? prepareHumanLashCardMesh(cards) : prepareHumanLashMesh(set, kind);
    const rails = kind === "card" ? cards.rails : set;
    const rings = rails.segments + 1;
    const corners = kind === "tube" ? 5 : kind === "ribbon" ? 2 : 1;
    const points = new Float64Array(3 * rails.count * rings);
    let reads = 0;
    const measured = new Proxy(points, {
      get(target, key) {
        if (typeof key === "string" && /^\d+$/u.test(key)) ++reads;
        return Reflect.get(target, key, target);
      },
    });
    assert.throws(() => mesh.write({ points: new Float64Array(0) }), RangeError);
    for (const direction of [1, -1, 1]) {
      // A straight shaft along X has normal +Y. A card spans +Z, so
      // reversing its rail also reverses the face normal.
      for (let i = 0; i < rails.count; ++i)
        for (let k = 0; k < rings; ++k) {
          const at = 3 * (i * rings + k);
          points[at] = direction * k / 1024;
          points[at + 2] = (i + 1) / 1024;
        }
      mesh.write({ points: measured });
      for (let i = 0; i < rails.count; ++i)
        for (let k = 0; k < rings; ++k) {
          const at = 3 * (i * rings + k);
          const radius = kind === "card" ? 0 : radii[i]! * taperHumanLash(k / rails.segments);
          for (let j = 0; j < corners; ++j) {
            const turn = kind === "tube" ? Math.PI * j / 2 : Math.PI * (j - 0.5);
            const y = AutoMovieGeometryMath.cos(turn);
            const z = direction * AutoMovieGeometryMath.sin(turn);
            const v = at * corners + 3 * j;
            assert.ok(mesh.positions[v] === Math.fround(points[at]!));
            assert.ok(mesh.positions[v + 1] === Math.fround(radius * y));
            assert.ok(mesh.positions[v + 2] === Math.fround(points[at + 2]! + radius * z));
            assert.ok(mesh.normals[v] === 0);
            assert.ok(mesh.normals[v + 1] === (kind === "card" ? direction : kind === "tube" ? Math.fround(y) : 1));
            assert.ok(mesh.normals[v + 2] === (kind === "tube" ? Math.fround(z) : 0));
          }
        }
    }
    work.push(reads);
    expected.push(3 * points.length);
  }
  assert.deepEqual(work, expected);
});

test.each([8, 16])("coverHumanLashes packs card UVs without rasterizing the atlas before draw is called for %s lashes", (lashCount): void => {
  const { set, positions, paths, radii, radiusReads, segments, points, roots, pathReads } = lashes(lashCount);
  const covered = coverHumanLashes(set, positions);

  // The four rails reuse their root's radius. The first raster read
  // still belongs to draw(), including when the blend is absent.
  const readsBeforeDraw = radiusReads.slice();
  const pathsBeforeDraw = pathReads();
  assert.ok(readsBeforeDraw.every((reads) => reads <= 1));
  assert.ok(covered.uvs.length > 0 && covered.uvs.every((v: number): boolean => v >= 0 && v <= 1));

  // Positive control: requesting the first colour picture builds the strand raster buffers and draws the atlas.
  const picture = covered.draw(null);
  assert.equal(picture.width, 512);
  assert.equal(picture.height, 512);
  const rasterReads = radiusReads.map((count, i) => count - readsBeforeDraw[i]!);
  // A first draw needs the radius once per lash, never again per
  // station. The cards already have the path, even on a first draw.
  const work = { rasterReads: [...rasterReads], paths: pathReads() - pathsBeforeDraw };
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
  const beforeReference = pathReads();
  const reference = bakeHumanHairAtlas(
    direct, new Float32Array(3 * lashCount * points).fill(1), new Float32Array(lashCount * points).fill(1),
    layHumanLashCards(roots).map(({ card }) => card), 512, Math.max(...radii),
  );
  assert.ok(picture.shade.every((v, i) => v === reference.shade[i]));
  assert.equal(picture.shade.length, reference.shade.length);
  assert.ok(rasterReads.every((reads) => reads === 1) && beforeReference === pathsBeforeDraw, JSON.stringify(work));
  assert.deepEqual({ paths: pathsBeforeDraw, radii: [...readsBeforeDraw] }, {
    paths: lashCount, radii: new Array<number>(lashCount).fill(1),
  });
});
