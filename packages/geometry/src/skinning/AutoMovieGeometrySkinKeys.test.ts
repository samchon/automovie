import type {
  IAutoMovieMesh,
  IAutoMovieModelOutput,
  IAutoMovieModelPart,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieGeometrySkinKeys } from "./AutoMovieGeometrySkinKeys";

type Model = Parameters<typeof AutoMovieGeometrySkinKeys.prepareModel>[0];

function rig(ids: string[]): NonNullable<Model["rig"]> {
  return {
    root: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    rig: {
      type: "rig", id: "figure", joints: [],
      links: [{ id: "root", mass: null, solids: [] }],
      channels: ids.map((id) => ({ id, unit: "share", range: null, rest: 0 })),
    },
  };
}

test("skin keys group each output once, retaining order and exact-case priority", () => {
  for (const count of [8, 16]) {
    const ids = Array.from({ length: count }, (_, i) => "part" + i);
    const { poser } = AutoMovieGeometrySkinKeys.prepareModel({ parts: [], rig: rig([...ids, "Mix", "mix", "MIX"]) });
    let reads = 0;
    const outputs: IAutoMovieModelOutput[] = ids.map((channel, i) => ({
      channel, factor: -i,
      get to() {
        ++reads;
        return { type: "morph" as const, target: ids[count - i - 1]! };
      },
    }));
    const names = [...ids, "Mix", "mix", "mix"];
    const expected = [
      ...ids.map((_, i) => [{ channel: count - i - 1, factor: -(count - i - 1) }]),
      ...[count, count + 1, count + 1].map((channel) => [
        { channel, factor: 1 }, { channel: count + 2, factor: 1 },
      ]),
    ];
    for (const factor of [0, 2, -0]) {
      outputs[0]!.factor = factor;
      expected[count - 1]![0]!.factor = factor;
      reads = 0;
      assert.deepEqual(AutoMovieGeometrySkinKeys.listShares(names, poser!.rig, outputs), expected);
      assert.equal(reads, count);
    }
    reads = 0;
    assert.deepEqual(AutoMovieGeometrySkinKeys.listShares([], poser!.rig, outputs), []);
    assert.equal(reads, 0);
  }
});

test("one binding of the outputs gives each mesh the channels that its own spellings ask for", () => {
  const { poser } = AutoMovieGeometrySkinKeys.prepareModel({ parts: [], rig: rig(["Mix", "mix", "lift"]) });
  const shares = AutoMovieGeometrySkinKeys.prepareShares(poser!.rig, [
    { channel: "lift", factor: 3, to: { type: "morph", target: "lid" } },
  ]);
  // A free channel moves the target of its name, and one of another case where the mesh lacks its own.
  const [upper, lower] = [{ channel: 0, factor: 1 }, { channel: 1, factor: 1 }];
  const meshes = [
    { names: ["Mix"], expected: [[upper, lower]] },
    { names: ["mix", "Mix"], expected: [[lower], [upper]] },
    { names: ["lid", "MIX", "lift"], expected: [[{ channel: 2, factor: 3 }], [upper, lower], []] },
  ];
  for (const { names, expected } of [...meshes, ...meshes]) assert.deepEqual(shares(names), expected);
});

test("skin keys skip idle meshes and empty dressing, sharing scale targets across solves", () => {
  const to = { type: "scale", axis: "x", part: "sheet" } as const;
  let outputsRead = 0, positionsRead = 0, partsRead = 0;
  const outputs: IAutoMovieModelOutput[] = [{
    channel: "grow", factor: 1, get to() { ++outputsRead; return to; },
  }];
  const make = (size: number, joint: string, active: boolean): IAutoMovieModelPart => {
    const mesh: IAutoMovieMesh = {
      get positions() { ++positionsRead; return [0, 0, 0, size, 0, 0, 0, 1, 0]; },
      indices: [0, 1, 2], uvs: null, normals: null,
      skin: {
        joints: [joint], influences: 1, boneIndices: [0, 0, 0], weights: [1, 1, 1],
        ...(active ? { strain: { maximum: 1.1, radii: [0.1] } } : {}),
      },
    };
    return {
      geometry: { type: "mesh", mesh }, id: "sheet", name: "sheet",
      transform: null, attachedBone: null, material: null,
    };
  };
  const setup = rig(["grow"]);
  const idle = AutoMovieGeometrySkinKeys.prepareModel({ rig: setup, parts: [make(1, "root", false)], outputs });
  assert.deepEqual(idle.skins, []);
  const lost = AutoMovieGeometrySkinKeys.prepareModel({ rig: setup, parts: [make(1, "absent", true)], outputs });
  assert.deepEqual(lost.lost, ["sheet"]);
  assert.equal(positionsRead, 0);
  assert.equal(outputsRead, 0);
  assert.equal(AutoMovieGeometrySkinKeys.dressModel({ get parts() { ++partsRead; return []; } }, idle, {
    wearer: { skin: "sheet", obstacles: [] }, layers: [],
    update: () => { throw new Error("no garment"); },
  }), idle);
  assert.equal(partsRead, 0);
  let before: AutoMovieGeometrySkinKeys.IModel | undefined;
  for (const size of [1, 2, 1]) {
    const part = make(size, "root", true);
    const model = { rig: setup, parts: [part], outputs };
    const changed = AutoMovieGeometrySkinKeys.addScaleTargets(part, outputs);
    assert.ok(changed.geometry.type === "mesh" && part.geometry.type === "mesh");
    assert.equal(part.geometry.mesh.targets, undefined);
    const target = changed.geometry.mesh.targets![0]!;
    assert.equal(target.name, AutoMovieGeometrySkinKeys.scaleTarget(to));
    assert.equal(target.positions[3], size);
    outputsRead = 0;
    const prepared: AutoMovieGeometrySkinKeys.IModel = AutoMovieGeometrySkinKeys.prepareModel(model, before);
    assert.deepEqual(prepared.skins[0]!.reads, [0]);
    assert.deepEqual(prepared.skins[0]!.mesh, changed.geometry.mesh);
    const first = prepared.solve(prepared.poser!.rest);
    assert.deepEqual(prepared.solve(prepared.poser!.rest), first);
    assert.ok(outputsRead <= 2);
    const fresh = AutoMovieGeometrySkinKeys.prepareModel(model);
    assert.deepEqual(first, fresh.solve(fresh.poser!.rest));
    before = prepared;
  }
});

test("skin keys measure only reached displacements across the limit and clear earlier corrections", () => {
  const empty = { unit: 1, corrected: [], vertices: new Int32Array(), shifts: new Float64Array() };
  for (const scale of [1e-200, 1, 1e200]) {
    for (const count of [8, 16]) {
      let probes = 0;
      const limits = new Proxy(new Float64Array(count).fill(scale), {
        get(target, name) { ++probes; return Reflect.get(target, name, target); },
      });
      const measure = AutoMovieGeometrySkinKeys.prepareMiss(Int32Array.of(count - 1), count, limits);
      const shifted = { ...empty, corrected: [scale, 0, 0] };
      assert.equal(measure(shifted, shifted, 0.5, { ...empty, corrected: [0, 0, 0] }), 1);
      for (const ratio of [0.5, 1, 2, 0.5]) {
        const solved = {
          ...empty, vertices: Int32Array.of(count - 1), shifts: Float64Array.of(scale * ratio, 0, 0),
        };
        assert.equal(measure(empty, empty, 0.5, solved), ratio);
        assert.equal(AutoMovieGeometrySkinKeys.prepareMiss(new Int32Array(), count)(empty, empty, 0.5, solved), scale * ratio);
      }
      assert.equal(probes, 5);
    }
  }
});

test("skin keys describe distinct text and visit each field once through edits", () => {
  for (const count of [128, 256]) {
    let reads = 0, label = "\ud800";
    const data = Array.from({ length: count }, () => ({ get name() { ++reads; return label; } }));
    const first = AutoMovieGeometrySkinKeys.describe(data);
    label = "\ufffd";
    assert.notDeepEqual(AutoMovieGeometrySkinKeys.describe(data), first);
    label = "\ud800";
    assert.deepEqual(AutoMovieGeometrySkinKeys.describe(data), first);
    assert.equal(reads, 3 * count);
    assert.deepEqual(AutoMovieGeometrySkinKeys.describe("\ud83d\ude80").subarray(9), new TextEncoder().encode("🚀"));
  }
});

test("skin keys settle a non-empty garment with one wearer solve per pose through edits and undo", () => {
  const positions = [0, 0, 0, 1, 0, 0, 0, 1, 0];
  const indices = [0, 1, 2];
  function sheet(id: string, body: boolean): IAutoMovieModelPart {
    return {
      id, name: id, transform: null, material: null, attachedBone: null,
      geometry: { type: "mesh", mesh: {
        positions, indices, uvs: null, normals: null,
        skin: {
          joints: ["root"], influences: 1, weights: [1, 1, 1], boneIndices: [0, 0, 0],
          ...(body ? { strain: { maximum: 1.1, radii: [0.1] } } : {}),
        },
      } },
    };
  }
  const model: Model = { parts: [sheet("body", true), sheet("layer.patch", false)], rig: rig([]) };
  const base = AutoMovieGeometrySkinKeys.prepareModel(model);
  assert.equal(base.skins.length, 1);
  const wearer = base.skins[0]!;
  let solves = 0;
  let draws = 0;
  const draw = wearer.draw;
  Object.defineProperty(wearer, "draw", {
    value: (...args: Parameters<typeof draw>) => { ++draws; return draw(...args); },
  });
  const original = wearer.solve;
  Object.defineProperty(wearer, "solve", {
    value: (...args: Parameters<typeof original>) => { ++solves; return original(...args); },
  });
  function dress(source: AutoMovieGeometrySkinKeys.IModel, amount: number, tick: () => void): AutoMovieGeometrySkinKeys.IModel {
    return AutoMovieGeometrySkinKeys.dressModel(model, source, {
      wearer: { skin: "body", obstacles: [] },
      layers: [{
        name: "patch", positions: Float64Array.from(positions), indices,
        color: { r: 1, g: 1, b: 1, a: 1, hex: null },
      }],
      update(points, layers) {
        tick();
        assert.deepEqual(Array.from(points), positions);
        for (let i = 2; i < positions.length; i += 3) layers[0]![i]! += amount;
        return { success: true, regions: [] };
      },
    });
  }
  // A separate unlit solve is observable. The dressed track should reuse the
  // surface returned by the lit draw instead of solving the wearer twice.
  wearer.solve(base.poser!.rest);
  assert.deepEqual([draws, solves], [0, 1]);
  for (const lift of [0.125, 0.25, 0.125]) {
    let updates = 0;
    solves = 0;
    draws = 0;
    const dressed: AutoMovieGeometrySkinKeys.IModel = dress(base, lift, () => { ++updates; });
    assert.equal(dressed.poser, base.poser);
    assert.equal(dressed.skins[0], wearer);
    assert.equal(dressed.skins.length, base.skins.length + 1);
    assert.deepEqual([draws, solves], [0, 0]);
    const fresh = dress(AutoMovieGeometrySkinKeys.prepareModel(model), lift, () => {});
    const expected = fresh.solve(fresh.poser!.rest);
    assert.deepEqual(expected.map(({ part }) => part), ["body", "layer.patch"]);
    assert.deepEqual(Array.from(expected[1]!.keys[0]!.surface.shifts), [0, 0, lift, 0, 0, lift, 0, 0, lift]);
    for (let i = 1; i <= 16; ++i) {
      assert.deepEqual(dressed.solve(base.poser!.rest), expected);
      assert.equal(updates, i);
      assert.deepEqual([draws, solves], [i, 0]);
    }
    assert.equal(base.skins.length, 1);
  }
});

test("one grouping of the outputs scales every part along its own axes, and reads each output once", () => {
  let reads = 0;
  // The two channels on x add up to the one on y, so both axes carry one weight.
  const scales = [["leaf", "x", 1], ["leaf", "x", 2], ["leaf x", "z", 1], ["leaf", "y", 3]] as const;
  const outputs: IAutoMovieModelOutput[] = scales.map(([part, axis, factor]) => ({
    channel: "grow", factor, get to() { ++reads; return { type: "scale" as const, part, axis }; },
  }));
  const partOf = (id: string): IAutoMovieModelPart => ({
    id, name: id, transform: null, material: null, attachedBone: null,
    geometry: { type: "mesh", mesh: {
      positions: [1, 2, 3], normals: [1, 2, 4], indices: null, uvs: null,
      skin: { joints: ["root"], influences: 1, boneIndices: [0], weights: [1] },
    } },
  });
  const expected = [
    { id: "leaf", targets: [["#scale.x leaf", [1, 0, 0], [0, 0, 4]], ["#scale.y leaf", [0, 2, 0], [0, 0, 0]]] },
    { id: "leaf x", targets: [["#scale.z leaf x", [0, 0, 3], [1, 2, 0]]] },
    { id: "x leaf", targets: undefined },
  ];
  const scale = AutoMovieGeometrySkinKeys.prepareScaleTargets(outputs);
  for (const { id, targets } of [...expected, ...[...expected].reverse()]) {
    const part = partOf(id);
    const { geometry } = scale(part);
    assert.ok(geometry.type === "mesh");
    assert.deepEqual(
      geometry.mesh.targets?.map(({ name, positions, normals }) => [name, [...positions], [...normals!]]), targets,
    );
    if (!targets) assert.equal(scale(part).geometry, part.geometry);
  }
  assert.equal(reads, outputs.length);
  const names = ["leaf", "leaf x", "x leaf"].flatMap((part) =>
    (["x", "y", "z"] as const).map((axis) => AutoMovieGeometrySkinKeys.scaleTarget({ part, axis })));
  assert.equal(new Set(names).size, 9);
});
