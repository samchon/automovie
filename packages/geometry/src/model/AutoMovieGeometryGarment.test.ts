import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentPattern,
  IAutoMovieGarmentTopology,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryGarment } from "../index";
import { cutGarment } from "../internal/garment-cut/cutGarment";

describe("AutoMovieGeometryGarment", () => {
  test("a translated irregular ring retains its small offsets and cancelling coordinates", () => {
    const a = 2 ** 48;
    const points = [
      { x: a, y: a, z: a }, { x: a + 1 / 16, y: a, z: 1 / 64 },
      { x: a + 1 / 8, y: a, z: -a }, { x: a + 1 / 16, y: a, z: -1 / 8 },
    ];
    for (const order of [points, [...points].reverse()]) {
      const center = AutoMovieGeometryGarment.ringCenter({
        points: order, line: [{ x: a, y: 0, z: 0 }, { x: a, y: a, z: 0 }],
        front: { x: 0, y: 0, z: 1 },
      });
      assert.deepEqual(center, { x: a + 1 / 16, y: a, z: -7 / 256 });
    }
  });

  test("measures full thickness in triangle order from the panel and corner plies", (): void => {
    for (const scale of [1 / 1024, 1, 32])
      for (const reverse of [false, true]) {
        const base: number = scale / 2;
        const override: string = reverse ? "reinforcement" : "lining";
        const other: string = reverse ? "right" : "web";
        const pattern: IAutoMovieGarmentPattern = { panels: [{
          id: override, grain: { x: 0, y: 1 }, edges: [],
          fabric: { id: "dense", density: 2, thickness: 2 * scale, warp: 20, weft: 10, shear: 5, bending: 0, damping: 0, friction: 0 },
        }] };
        const panels = [other, other, other, override, override, override];
        const indices = reverse ? [4, 5, 3, 1, 2, 0] : [0, 1, 2, 3, 4, 5];
        const plies = [1, 3, 5, 1, 1, 1];
        const result = AutoMovieGeometryGarment.measureThickness({ panels, indices, plies }, pattern, base);
        plies.fill(7);
        const expected = [3 * base, 2 * scale];
        assert.deepEqual(Array.from(result.faces!), reverse ? expected.reverse() : expected);
        assert.deepEqual(Array.from(result.stacks!), reverse ? [1, 3] : [3, 1]);
        assert.equal(result.maximum, 2 * scale);
        assert.deepEqual(AutoMovieGeometryGarment.measureThickness({ panels, indices }, { panels: [] }, base),
          { base, maximum: base });
        assert.deepEqual(AutoMovieGeometryGarment.measureThickness({ panels, indices: [] }, pattern, base),
          { base, maximum: base });
        const triple = AutoMovieGeometryGarment.measureThickness(
          { panels, indices, plies: panels.map(() => 3) }, { panels: [] }, base,
        );
        assert.deepEqual(Array.from(triple.faces!), [3 * base, 3 * base]);
        assert.equal(triple.maximum, 3 * base);
      }
  });

  test("shares a band across a bent rim and keeps the two local ply means", (): void => {
    const flat = [{ x: 0, y: 0 }, { x: 0, y: -3 }, { x: 4, y: -3 }, { x: 4, y: 0 }];
    const topology: IAutoMovieGarmentTopology = {
      flat, particles: [0, 1, 2, 3], masses: [1, 1, 1, 1], plies: [2, 1, 3, 4],
      indices: [0, 1, 2, 0, 2, 3], panels: flat.map(() => "web"), seams: [],
      rims: [{ particles: [0, 1, 2, 3], names: ["band", "band", "free", "free"] }],
    };
    const pattern: IAutoMovieGarmentPattern = { panels: [{
      id: "web", grain: { x: -1, y: 0 },
      edges: [{ id: "side", points: flat.slice(0, 3), allowance: 0, opening: "band" }],
    }] };
    const read = (depth: number) => AutoMovieGeometryGarment.heldParticles(
      { pattern, holds: [{ opening: "band", depth }] }, topology,
    ).map(({ particle, below }) => ({ particle, below }));
    const band = [0, 1, 2].map((particle) => ({ particle, below: 0 }));
    assert.deepEqual(read(2), band);
    assert.deepEqual(read(3), [...band, { particle: 3, below: 3 }]);
    const result = AutoMovieGeometryGarment.measureThickness(topology, pattern, 1 / 64);
    assert.deepEqual(Array.from(result.faces!), [2 / 64, 3 / 64]);
    assert.equal(result.maximum, 3 / 64);
  });

  test("keeps a representable ply mean and exposes overflow of the finished thickness", (): void => {
    const cut = { panels: ["x", "x", "x"], indices: [0, 1, 2], plies: [1, 1, 1].map(() => Number.MAX_VALUE / 2) };
    const read = (base: number) => AutoMovieGeometryGarment.measureThickness(cut, { panels: [] }, base);
    assert.equal(read(1).maximum, Number.MAX_VALUE / 2);
    assert.equal(read(4).maximum, Infinity);
  });

  test("holds both ends of a named rim and precisely its band on the originating chart", (): void => {
    for (const scale of [1e-180, 1 / 64, 1, 8, 1e180])
      for (const flip of [false, true]) {
        const point = (x: number, y: number) => flip
          ? { x: -scale * y, y: scale * x }
          : { x: scale * x, y: scale * y };
        const flat = [point(0, 0), point(1, 0), point(0, 1 / 8)];
        const id = flip ? "chart" : "outer";
        const opening = flip ? "join" : "edge";
        const topology: IAutoMovieGarmentTopology = {
          flat: [...flat, ...flat], panels: [id, id, id, "other", "other", "other"],
          particles: [0, 1, 2, 3, 4, 5], indices: [0, 1, 2, 3, 4, 5], masses: flat.concat(flat).map(() => 1),
          seams: [], rims: [{ particles: [1, 2, 0], names: ["free", "free", opening] }],
        };
        const pattern: IAutoMovieGarmentPattern = { panels: [{
          id, grain: point(1, 0),
          edges: [{ id: "run", points: flat.slice(0, 2), allowance: 0, opening }],
        }] };
        const read = (depth?: number) => {
          const hold = { opening, depth, around: "limb" };
          return AutoMovieGeometryGarment.heldParticles({ pattern, holds: [hold] }, topology)
            .map(({ particle, below, hold: by }) => {
              assert.equal(by, hold);
              return { particle, below };
            });
        };
        const rim = [{ particle: 0, below: 0 }, { particle: 1, below: 0 }];
        assert.deepEqual(read(), rim);
        assert.deepEqual(read(scale / 16), rim);
        assert.deepEqual(read(scale / 8), [...rim, { particle: 2, below: scale / 8 }]);
        assert.deepEqual(AutoMovieGeometryGarment.heldParticles({ pattern, holds: [] }, topology), []);
      }
  });
});

const garment = AutoMovieGeometryGarment;

test("garment thickness touches only requested panels and three plies per face", () => {
  for (const count of [8, 16]) {
    let scans = 0, reads = 0;
    const pattern = { get panels() { ++scans; return []; } };
    const panels = Array<string>(3 * count).fill("plain");
    const indices = panels.map((_, i) => i);
    const values = panels.map(() => 1);
    const plies = new Proxy(values, {
      get(target, name) {
        if (typeof name === "string" && /^\d+$/.test(name)) ++reads;
        return Reflect.get(target, name);
      },
    });
    assert.deepEqual(garment.measureThickness({ panels, indices: [], plies }, pattern, 2), { base: 2, maximum: 2 });
    assert.equal(scans, 0);
    assert.equal(reads, 0);
    assert.deepEqual(garment.measureThickness({ panels, indices }, pattern, 2), { base: 2, maximum: 2 });
    for (const height of [1, 4, 1]) {
      values[0] = height;
      reads = 0;
      const result = garment.measureThickness({ panels, indices, plies }, pattern, 2);
      assert.equal(reads, 3 * count);
      assert.equal(result.stacks!.length, count);
      assert.equal(result.maximum, height === 1 ? 2 : 4);
      assert.equal(result.faces?.length, height === 1 ? undefined : count);
      assert.deepEqual(result, garment.measureThickness({ panels, indices, plies: [...values] }, pattern, 2));
    }
  }
});

test("garment holds group rim ends once in declaration order and retain the rim over a later band", () => {
  for (const count of [8, 16]) {
    let reads = 0;
    const flat = Array.from({ length: count }, (_, x) => ({ x, y: 0 }));
    const particles = flat.map((_, i) => i);
    const names = new Proxy(particles.map(String), {
      get(target, name) {
        if (typeof name === "string" && /^\d+$/.test(name)) ++reads;
        return Reflect.get(target, name);
      },
    });
    const topology: IAutoMovieGarmentTopology = {
      flat, particles, indices: [], panels: flat.map(() => "panel"),
      masses: flat.map(() => 1), seams: [], rims: [{ particles, names }],
    };
    const holds = particles.map((i) => ({ opening: String(i) }));
    const pattern: IAutoMovieGarmentPattern = { panels: [{
      id: "panel", grain: { x: 0, y: 1 },
      edges: [{ id: "line", allowance: 0, points: [{ x: 0, y: 1 }, { x: count, y: 1 }], opening: "band" }],
    }] };
    const read = (depth: number) => garment.heldParticles({
      pattern, holds: [...holds, { opening: "band", depth }],
    }, topology);
    let offsets = 0;
    const measured = flat.map((p) => ({ get x() { ++offsets; return p.x; }, y: p.y }));
    const hold = { opening: "band", depth: 1 };
    const band = garment.heldParticles({ pattern, holds: [hold] }, { ...topology, flat: measured });
    assert.equal(offsets, count);
    assert.deepEqual(band, particles.map((particle) => ({ particle, below: 1, hold })));
    for (const depth of [0.5, 1, 0.5]) {
      reads = 0;
      const actual = read(depth);
      assert.equal(reads, count);
      assert.deepEqual(actual, particles.map((particle) => ({
        particle, below: 0, hold: holds[particle || count - 1],
      })));
      assert.deepEqual(read(depth), actual);
    }
  }
});

test("garment sites keep finite frames and rim weights across scale and collapsed faces", () => {
  const mouth: IAutoMovieGarmentTopology.IMouthSite = { id: "hem", type: "mouth", particles: [0, 1, 2, 3] };
  const face: IAutoMovieGarmentTopology.IFaceSite = {
    type: "face", side: "outer", normal: "y", id: "front", particles: [0, 1, 2],
    weights: [0.5, 0, 0.5], along: [1, 0],
  };
  for (const scale of [1, 1e-180, 1e180, 1e307, 1]) {
    const corners = [[0, 0], [2, 0], [2, 1], [0, 1]].map(([x, y]) => ({ x: x! * scale, y: y! * scale, z: 0 }));
    assert.equal(garment.readSite(face, (i) => ({ x: scale * i, y: scale * i, z: 0 })), null);
    for (const site of [face, mouth]) {
      let reads = 0;
      const frame = garment.readSite(site, (i) => { ++reads; return corners[i]!; });
      assert.equal(reads, site.particles.length);
      assert.ok(frame);
      assert.ok(Math.abs(frame.position.x / scale - 1) < 1e-14);
      assert.ok(Math.abs(frame.position.y / scale - 0.5) < 1e-14);
      assert.ok(Object.values(frame.rotation).every(Number.isFinite));
      assert.equal(garment.readSite(site, () => corners[0]!), null);
    }
    let reads = 0;
    const observed = corners.map((point) => ({ ...point, get x() { ++reads; return point.x; } }));
    for (const weight of garment.rimWeights(observed)) assert.ok(Math.abs(weight - 0.25) < 1e-14);
    assert.equal(reads, 2 * corners.length);
  }
  const large = Number.MAX_VALUE;
  const endpoints = [{ x: -large, y: 0, z: 0 }, { x: large, y: 0, z: 0 }];
  assert.deepEqual(garment.rimWeights(endpoints), [0.5, 0.5]);
  assert.deepEqual(garment.rimWeights([]), []);
});

test("garment solids read each shared closure and active face once through edits and undo", () => {
  for (const count of [8, 16]) {
    const base = { x: 0, y: 0, z: 0 };
    const plane: IAutoMovieGarmentTopology.IFacePlace = {
      particles: [0, 1, 2], weights: [1, 0, 0], along: [1, 0],
    };
    const site: IAutoMovieGarmentTopology.IFaceSite = {
      ...plane, type: "face", id: "mount", normal: "y", side: "outer",
      stops: [
        { ...plane, closure: "a", weights: [0, 1, 0] },
        { ...plane, closure: "b", weights: [0, 0, 1] },
      ],
    };
    const transform = {
      translation: base, rotation: { ...base, w: 1 }, scale: { x: 1, y: 1, z: 1 },
    };
    const form = {
      geometry: { type: "mesh" as const, mesh: {
        positions: [0, 0, 0, 1, 0, 0, 0, 1, 0], indices: [0, 1, 2], uvs: null, skin: null, normals: null,
      } },
      transform,
    };
    const solids = Array.from({ length: count }, (_, i) => ({
      id: String(i), mass: 1, radius: 0.1, site: "mount", forms: [form, form],
      line: [base, { ...base, y: 1 }] as const,
    }));
    const topology = { particles: [0, 1, 2], sites: [site] };
    const positions = form.geometry.mesh.positions;
    assert.equal(garment.namePart("coat"), "layer.coat");
    for (const closed of [[], ["b", "a"], ["a"], []]) {
      let accesses = 0;
      const counted = new Proxy(positions, {
        get(target, key) { ++accesses; return Reflect.get(target, key); },
      });
      const active = garment.resolveSite(site, closed);
      assert.ok(active.type === "face");
      assert.equal(active.weights[closed.includes("b") ? 2 : closed.includes("a") ? 1 : 0], 1);
      const result = garment.placeSolids("coat", { topology, solids }, counted, closed);
      assert.equal(accesses, 9);
      assert.deepEqual(result, garment.placeSolids("coat", { topology, solids }, [...positions], [...closed]));
      assert.equal(result.parts.length, count * 2);
      result.parts.forEach((part, i) => {
        assert.equal(part.id, garment.namePart("coat", String(i >> 1), i % 2));
        assert.equal(part.id, "layer.coat/" + (i >> 1) + (i % 2 ? ".1" : ""));
        assert.deepEqual(result.carriers[i], { x: active.weights[1], y: active.weights[2], z: 0 });
      });
      assert.deepEqual(garment.placeSolids("coat", { topology, solids }, positions.map(() => 0), closed).parts, []);
    }
  }
});

test("garment cuts register once and reuse finished topology through spacing and pose edits", () => {
  let registered = 0, drafts = 0;
  const registry: IAutoMovieCompilerRegistry = {
    register(definition) {
      assert.equal(definition.name, "garment.cut");
      ++registered;
      return (context, key) => definition.execute(context, key);
    },
  };
  const context = {
    service<Input, Output>(name: string, run: (data: Input) => Output, data: Input) {
      ++drafts;
      assert.equal(name, "garment.draft");
      return run(data);
    },
  } as IAutoMovieCompilerQueryContext;
  const cut = garment.install(registry);
  assert.equal(registered, 1);
  assert.equal(drafts, 0);
  const draft = (width: number) => {
    const result = cut(context, {
      type: "garment", id: "sheet", name: "sheet", density: 0.2, spacing: 0.125, seams: [],
      pieces: [{ id: "face", grain: { x: 0, y: 1 }, runs: [
        { id: "base", from: { x: 0, y: 0 }, allowance: 0, opening: "hem" },
        { id: "right", from: { x: width, y: 0 }, allowance: 0, opening: "side" },
        { id: "top", from: { x: width, y: 1 }, allowance: 0, opening: "waist" },
        { id: "left", from: { x: 0, y: 1 }, allowance: 0, opening: "side" },
      ] }],
    }, {});
    assert.ok(result.success);
    return result.value;
  };
  for (const width of [1, 2, 1]) {
    const source = draft(width);
    const full = source.topology!;
    assert.ok(!garment.coarsen(source, 0.125).success);
    const reduced = garment.coarsen(source, 0.5);
    assert.ok(reduced.success);
    assert.deepEqual(reduced, garment.coarsen(draft(width), 0.5));
    assert.ok(reduced.value.topology.masses.length < full.masses.length);
    assert.ok(reduced.value.topology.indices.length < full.indices.length);
    assert.equal(reduced.value.shown.length, full.masses.length);
    assert.equal(reduced.value.taken.length, reduced.value.topology.masses.length);
    for (const { weights } of [...reduced.value.shown, ...reduced.value.taken])
      assert.ok(Math.abs(weights.reduce((total, weight) => total + weight, 0) - 1) < 1e-12);
    const original = reduced.value.topology;
    let setups = 0;
    const topology = { ...original, get indices() { ++setups; return original.indices; } };
    const settings = { levels: 1, tolerance: 0.00025 };
    const finish = garment.prepareFinish([{ topology, thickness: 0.001 }], settings);
    const built = setups;
    assert.ok(built > 0);
    const xyz = new Float64Array(original.masses.length * 3);
    for (const [i, v] of original.particles.entries()) {
      xyz[3 * v] = original.flat[i]!.x;
      xyz[3 * v + 1] = original.flat[i]!.y;
    }
    for (const z of [0, 0.25, 0]) {
      xyz[2] = z;
      const fresh = garment.prepareFinish([{ topology: original, thickness: 0.001 }], settings);
      const placed = finish.place([xyz]);
      const expected = fresh.place([xyz]);
      assert.deepEqual(placed, expected);
      assert.deepEqual(finish.shade(placed), fresh.shade(expected));
      assert.deepEqual(finish.surfaces, fresh.surfaces);
      assert.equal(setups, built);
    }
  }
  assert.equal(registered, 1);
  assert.equal(drafts, 6);
  const invalid = {
    name: "refused", density: 0.2, spacing: 0.125, pieces: [], seams: [],
    limits: [
      { path: "panel.width", value: -1, above: 0, reason: "positive width" },
      { path: "panel.height", value: 0, above: 0, reason: "positive height" },
    ],
  };
  const direct = cutGarment({ garment: invalid, sections: {} });
  const refused = cut(context, { type: "garment", id: "refused", ...invalid }, {});
  assert.ok(!refused.success);
  assert.deepEqual(refused.errors.map(({ segments }) => segments), [["panel", "width"], ["panel", "height"]]);
  assert.deepEqual(refused, direct);
  assert.equal(drafts, 7);
  assert.equal(registered, 1);
});
