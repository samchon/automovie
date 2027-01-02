import { AutoMovieGeometryGarment } from "@automovie/geometry";
import type { IAutoMovieDressingSurface } from "@automovie/interface";
import assert from "node:assert/strict";
import { types } from "node:util";
import { test, vi } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { suppliedSection } from "./suppliedSection";
import { suppliedWearer } from "./suppliedWearer";

const surface: IAutoMovieDressingSurface = {
  type: "surface",
  positions: [-1, 0, -1, 2, 0, -1, 2, 0, 1, -1, 0, 1, -1, 1, -1, 2, 1, -1, 2, 1, 1, -1, 1, 1],
  indices: [0, 4, 1, 1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3, 3, 6, 7, 3, 7, 0, 0, 7, 4],
  joints: {},
};

test("a supplied wearer reserves its converted rows once and releases ownership after an edit", () => {
  const trial = AutoMovieCompiler.createJobTrial();
  using observed = new AutoMovieCompiler({ trial: () => trial });
  using ordinary = new AutoMovieCompiler();
  const input = { type: "dressing", id: "stand", wearer: surface, layers: [] } as const;
  assert.ok(observed.add(input).success);
  assert.ok(ordinary.add(input).success);
  const demand = { type: "wearer" } as const;
  const reference = { type: "reference", target: "dressing", id: input.id } as const;
  const expected = ordinary.model.product(reference, demand);
  assert.ok(expected.success);
  using reservations = vi.spyOn(trial, "reserve");
  const sizes = () => reservations.mock.calls.map(([bytes]) => bytes);
  const cold = observed.model.product(reference, demand);
  assert.deepEqual(cold, expected);
  assert.ok(cold.success);
  assert.ok(cold.value.positions instanceof Float64Array && cold.value.indices instanceof Uint32Array);
  cold.value.positions[0] = 55;
  cold.value.indices[0] = 7;
  const first = sizes();
  reservations.mockClear();
  assert.deepEqual(observed.model.product(reference, demand), expected);
  for (const length of [24 * Float64Array.BYTES_PER_ELEMENT, 24 * Uint32Array.BYTES_PER_ELEMENT])
    assert.equal(first.filter((size) => size === length).length, 1 + sizes().filter((size) => size === length).length);
  const bodyBytes = 8 * (surface.positions.length + surface.indices.length);
  assert.equal(sizes().includes(bodyBytes), false);
  reservations.mockClear();
  const drawn = observed.model.product(reference, { type: "dressed" });
  assert.ok(drawn.success);
  assert.deepEqual(drawn, ordinary.model.product(reference, { type: "dressed" }));
  assert.deepEqual(drawn.value.body[0]!.positions, surface.positions);
  assert.deepEqual(drawn.value.body[0]!.indices, surface.indices);
  assert.equal(sizes().filter((size) => size === bodyBytes).length, 1);
  assert.equal(trial.usage().live, 0);
  const bad = { ...input, wearer: { ...surface, indices: [0, 1, 8] } };
  assert.ok(observed.update(bad).success);
  assert.ok(ordinary.update(bad).success);
  reservations.mockClear();
  const refused = observed.model.product(reference, demand);
  assert.ok(!refused.success);
  assert.deepEqual(refused, ordinary.model.product(reference, demand));
  assert.equal(sizes().includes(24 * Float64Array.BYTES_PER_ELEMENT), false);
  assert.ok(!observed.model.product(reference, { type: "dressed" }).success);
  assert.equal(sizes().includes(bodyBytes), false);
  assert.equal(trial.usage().live, 0);
});

test("each typed obstacle copy adopts its own reservation and leaves the input untouched", () => {
  const positions = new Float32Array([0, 0, 0, 1, 0, 0, 0, 1, 0]);
  const indices = new Uint32Array([0, 1, 2]);
  const mesh = { positions, indices, skin: null, uvs: null, normals: null };
  const copies = new Map<ArrayBufferLike, number>();
  const result = suppliedWearer({
    ...surface, obstacles: [{ id: "flap", closed: false, mesh }],
  }, (size) => (buffer) => {
    assert.ok(buffer);
    assert.ok(types.isAnyArrayBuffer(buffer));
    assert.equal(copies.has(buffer), false);
    copies.set(buffer, size);
  });
  assert.ok(result.success);
  const copy = result.value.obstacles![0]!.mesh;
  assert.ok(copy.positions instanceof Float32Array && copy.indices instanceof Uint32Array);
  assert.deepEqual(copy, mesh);
  assert.notEqual(copy.positions.buffer, positions.buffer);
  assert.notEqual(copy.indices.buffer, indices.buffer);
  assert.equal(copies.get(copy.positions.buffer), positions.byteLength);
  assert.equal(copies.get(copy.indices.buffer), indices.byteLength);
  assert.equal(copies.size, 4);
});

test("a supplied plane splits the actual surface and respects explicit exclusions", (): void => {
  const wearer: ReturnType<typeof suppliedWearer> = suppliedWearer(surface);
  assert.ok(wearer.success);
  const section: ReturnType<typeof suppliedSection> = suppliedSection(
    wearer.value, undefined, "waist", { x: 0, y: 0.5, z: 0 },
  );
  assert.ok(section.success);
  assert.equal(section.value.frontLeft, 3);
  assert.equal(section.value.backRight, 2);
  assert.equal(suppliedSection(wearer.value, [], "waist", section.value.center).success, false);
});

test("a damaged mesh and out-of-range region both report their own source", (): void => {
  const result: ReturnType<typeof suppliedWearer> = suppliedWearer({
    ...surface, indices: [0, 1, 8], vertices: [-1],
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors[0]!.segments, ["wearer", "indices", 2]);
  assert.deepEqual(result.errors[1]!.segments, ["wearer", "vertices", 0]);
});

test("a supplied surface preserves declared joint pairs, frames and rings, and reports invalid entries", (): void => {
  const rings = {
    trunk: {
      points: [{ x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }],
      line: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
      front: { x: 0, y: 0, z: 1 },
    },
  };
  const pairs = [["leftHip", "rightHip"]] as const;
  const frames = {
    hips: { position: { x: 0, y: 0.9, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
  };
  const orientation = {
    hips: { x: 0, y: 0, z: 0, w: 1 },
  };
  const ok = suppliedWearer({ ...surface, pairs, frames, orientation, rings });
  assert.ok(ok.success);
  assert.deepEqual(ok.value.pairs, pairs);
  assert.deepEqual(ok.value.frames, frames);
  assert.deepEqual(ok.value.orientation, orientation);
  assert.deepEqual(ok.value.rings, rings);
  const bad = suppliedWearer({
    ...surface,
    pairs: [["", "rightHip"], ["hips", "hips"]],
    frames: {
      badPos: { position: { x: Number.MAX_VALUE, y: Number.MAX_VALUE, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      badRot: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 2 } },
    },
    orientation: {
      badOri: { x: 0, y: 0, z: 0, w: 0 },
    },
    rings: {
      " ": {
        points: [{ x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }],
        line: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
        front: { x: 0, y: 0, z: 1 },
      },
      short: { points: [{ x: 0, y: 0, z: 0 }], line: [{ x: 0, y: 0, z: 0 }], front: { x: 0, y: 0, z: 1 } },
      zeroFront: {
        points: [{ x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 }, { x: -1, y: 0, z: 0 }],
        line: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }],
        front: { x: 0, y: 0, z: 0 },
      },
    },
  });
  assert.ok(!bad.success);
  assert.deepEqual(
    bad.errors.map(({ segments }) => segments),
    [
      ["wearer", "pairs", 0],
      ["wearer", "pairs", 1],
      ["wearer", "frames", "badPos"],
      ["wearer", "frames", "badRot"],
      ["wearer", "orientation", "badOri"],
      ["wearer", "rings", " "],
      ["wearer", "rings", "short"],
      ["wearer", "rings", "zeroFront"],
    ],
  );
  const sparse = suppliedWearer({
    ...surface,
    rings: { trunk: rings.trunk, omitted: undefined as unknown as (typeof rings)["trunk"] },
  });
  assert.ok(sparse.success);
});


test("seam sources retain their order and report bad runs even when no row names them", (): void => {
  const last = Number.MAX_SAFE_INTEGER;
  const vertices = [null, null, null, null, null, null, null, null];
  const row = { domain: "torso", id: last - 1, count: 2 };
  for (const entries of [4, 8]) {
    let reads = 0;
    const sources = Array.from({ length: entries }, () => ({
      ...row, get count() { ++reads; return 2; },
    }));
    const supplied = suppliedWearer({ ...surface, physicalVertices: { sources, vertices } });
    assert.ok(supplied.success);
    // One read to count and one to copy each run into the owned result.
    assert.equal(reads, 2 * entries);
    assert.deepEqual(supplied.value.physicalVertices!.vertices, vertices);
    assert.equal(AutoMovieGeometryGarment.garmentWearerRows(supplied.value), undefined);
    reads = 0;
    assert.equal(AutoMovieGeometryGarment.garmentWearerRows({ positions: surface.positions, physicalVertices: { sources, vertices } }), undefined);
    assert.equal(reads, entries);
  }
  for (const [sources, ref, expected] of [
    [[{ ...row, domain: " " }, { ...row, id: last }], 4, [0, 1, 7]],
    [[{ ...row, count: 0 }, row], -1, [0, 7]],
    [[{ domain: "first", id: 0, count: last }, row], 1, [1]],
  ] as const) {
    const physicalVertices = { sources: [...sources], vertices: [...vertices.slice(0, 7), ref] };
    const supplied = suppliedWearer({ ...surface, physicalVertices });
    assert.ok(!supplied.success);
    assert.deepEqual(supplied.errors.map(({ segments }) => segments),
      expected.map((i) => ["wearer", "physicalVertices", i]));
    assert.throws(() => AutoMovieGeometryGarment.garmentWearerRows({ positions: surface.positions, physicalVertices }),
      /Invalid wearer seam source/);
  }
  assert.throws(() => AutoMovieGeometryGarment.garmentWearerRows({
    positions: surface.positions,
    physicalVertices: { sources: [row], vertices: [...vertices.slice(0, 7), 2] },
  }), /Invalid wearer seam reference/);
  const seam = {
    positions: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
    physicalVertices: {
      sources: [{ domain: "unused", id: 0 }, row, { domain: "torso", id: last }],
      vertices: [2, 3, 1, null],
    },
  };
  assert.deepEqual(AutoMovieGeometryGarment.garmentWearerRows(seam, (i) => i === 1), Uint32Array.of(1, 1, 2, 3));
});
