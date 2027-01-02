import { nclose } from "@automovie/config";
import type {
  IAutoMovieModelBrokenRequest,
  IAutoMovieModelBrokenSample,
  IAutoMovieModelReader,
  IAutoMovieModelSpanRequest,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartModel,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompiler } from "../../../AutoMovieCompiler";
import { createBarrierStaging } from "../../test/createBarrierStaging";
import { createSession } from "../createSession";
import { productionServices } from "../productionServices";
import type { IPartModelQueries } from "./IPartModelQueries";
import { createPartModelRigReader } from "./createPartModelRigReader";

const BLOCK: IAutoMoviePartLeaf = {
  type: "leaf",
  element: {
    shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
    weight: { type: "measured", kg: 1 },
    color: "#808080",
    roughness: 0.5,
  },
  ports: {
    base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
    top: { frame: { xyz: [0, 0.2, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
  },
};

function openRig(capacity?: number) {
  const runs: string[] = [];
  let queries: IPartModelQueries | undefined;
  const session = createSession({
    ...(capacity !== undefined && { capacity }),
    observe({ type, name }) {
      if (type === "execute") runs.push(name);
    },
  }, {
    ...productionServices,
    model(registry, host) {
      queries = host.openPartModelQueries(registry);
      return productionServices.model(registry, host);
    },
  });
  const view = session.open("");
  void view.model;
  const reader = createPartModelRigReader(() => {
    assert.ok(queries);
    return queries;
  });
  return { session, view, reader, count: (name: string) => runs.filter((run) => run === name).length };
}

const source = { target: "part-model", id: "tank" } as const;

test("registered density sources survive scaling, copied branches, edits and undo", () => {
  const branch: IAutoMoviePartModel = {
    type: "part-model", id: "branch",
    root: {
      part: { ...BLOCK, element: { ...BLOCK.element, weight: { type: "allocated" } } },
      slot: { demand: { mount: "top" } },
    },
  };
  const plant = (kg: number): IAutoMoviePartModel => ({
    type: "part-model", id: "plant",
    root: {
      part: {
        type: "assembly", base: "trunk",
        uses: { trunk: { part: { ...BLOCK, element: { ...BLOCK.element, weight: { type: "measured", kg } } } } },
        joins: {}, ports: { top: { use: "trunk", name: "top" } },
      },
      slot: { demand: { mount: "top" } },
    },
  });
  const tree = (densityFrom: readonly [string, ...string[]]): IAutoMoviePartModel => ({
    type: "part-model", id: "tree",
    root: { part: {
      type: "assembly", base: "plant", totalKg: 40,
      uses: {
        plant: { part: { type: "reference", target: "part-model", id: "plant" }, scale: 2 },
        twigs: {
          part: { type: "reference", target: "part-model", id: "branch" }, densityFrom,
          copies: [-1, 1].map((x) => ({ key: String(x), frame: { xyz: [x, 0, 0], xyzw: [0, 0, 0, 1] } } as const)),
        },
        crown: { part: { ...BLOCK, element: { ...BLOCK.element, weight: { type: "allocated" } } } },
      },
      joins: { seat: { type: "fixed", from: { use: "plant", name: "top" }, to: { use: "crown", name: "base" } } },
      ports: {},
    } },
  });
  const read = (compiler: AutoMovieCompiler, id = "tree") =>
    compiler.model.product({ target: "part-model", id }, { type: "masses" });
  using retained = new AutoMovieCompiler();
  for (const kg of [2, 3, 2]) {
    using fresh = new AutoMovieCompiler({ capacity: 0 });
    const models = [branch, plant(kg), tree(["plant", "trunk"])];
    assert.ok(retained.parts.replace(models).success);
    assert.ok(fresh.parts.replace(models).success);
    const result = read(retained);
    assert.deepEqual(result, read(fresh));
    assert.ok(result.success && result.value, JSON.stringify(result.success ? [] : result.errors));
    // A twig has one eighth the volume of the scaled trunk. Only the crown takes the remainder.
    const masses = Object.values(result.value).sort((a, b) => a - b);
    assert.equal(masses.length, 4);
    const expected = kg === 2 ? [2, 2, 16, 20] : [3, 3, 10, 24];
    masses.forEach((mass, i) => assert.ok(nclose(mass, expected[i]!, 1e-12)));
    assert.deepEqual(read(retained), result);
  }
  for (const path of [["plant", "missing"], [], null]) {
    assert.ok(retained.parts.update(tree(path as unknown as readonly [string, ...string[]])).success);
    const invalid = read(retained);
    assert.ok(!invalid.success);
    // Both copies report the same authored relation. The public result coalesces identical findings.
    assert.deepEqual(invalid.errors.map(({ kind, severity, segments, value }) => [kind, severity, segments.slice(-4), value]),
      [["reference", "error", ["part", "uses", "twigs", "densityFrom"], JSON.stringify(path)]]);
  }
  assert.ok(retained.parts.update({ ...branch, root: { ...branch.root, densityFrom: ["trunk"] } }).success);
  const standalone = read(retained, "branch");
  assert.ok(!standalone.success);
  assert.deepEqual(standalone.errors.map(({ kind, severity, segments }) => [kind, severity, segments.at(-1)]), [
    ["conflict", "error", "densityFrom"], ["reference", "error", "weight"],
  ]);
});

test("switches a density source between literal keyed and numbered occurrences", () => {
  const twig: IAutoMoviePartModel = {
    type: "part-model", id: "twig",
    root: { part: { ...BLOCK, element: { ...BLOCK.element, weight: { type: "allocated" } } } },
  };
  const tree = (label: string): IAutoMoviePartModel => ({
    type: "part-model", id: "tree",
    root: { part: {
      type: "assembly", base: "branch",
      uses: {
        branch: { part: { type: "reference", target: "part-model", id: twig.id }, densityFrom: [label] },
        wet: { part: BLOCK, copies: [{ key: "a/b", frame: { xyz: [0, 1, 0], xyzw: [0, 0, 0, 1] } }] },
        dry: {
          part: { ...BLOCK, element: { ...BLOCK.element, weight: { type: "measured", kg: 3 } } },
          course: { shape: { type: "line", along: "z", align: "min", length: 2 }, first: 10, count: 2 },
        },
      },
      joins: {}, ports: {},
    } },
  });
  using compiler = new AutoMovieCompiler();
  assert.ok(compiler.parts.replace([twig, tree("wet[a/b]")]).success);
  const read = (session: AutoMovieCompiler) =>
    session.model.product({ target: "part-model", id: "tree" }, { type: "properties" });
  for (const [label, mass] of [["wet[a/b]", 8], ["dry11", 10], ["wet[a/b]", 8]] as const) {
    using fresh = new AutoMovieCompiler();
    assert.ok(fresh.parts.replace([twig, tree(label)]).success);
    assert.ok(compiler.parts.update(tree(label)).success);
    const result = read(compiler);
    assert.deepEqual(result, read(fresh));
    assert.ok(result.success && result.value, JSON.stringify(result.success ? [] : result.errors));
    assert.ok(nclose(result.value.mass, mass, 1e-12));
    assert.deepEqual(read(compiler), result);
  }
});

test("the registered receiver moves both deferred and already measured centres of mass", () => {
  using compiler = new AutoMovieCompiler();
  const ref = { type: "reference", ...source } as const;
  for (const kg of [1, 2 ** 41, 1]) {
    const declaration: IAutoMoviePartModel = {
      type: "part-model",
      id: source.id,
      root: {
        part: { ...BLOCK, element: { ...BLOCK.element, weight: { type: "measured", kg } } },
        slot: { demand: { mount: "seat" }, names: { ports: { seat: "top" } } },
      },
    };
    assert.ok(compiler.parts.replace([declaration]).success);
    const answer = compiler.model.product(ref, { type: "properties" });
    assert.ok(answer.success && answer.value);
    const { mass, centerOfMass } = answer.value;
    assert.equal(mass, kg);
    assert.ok(nclose(centerOfMass.x, 0, 1e-12));
    assert.ok(nclose(centerOfMass.y, -0.2, 1e-12));
    assert.ok(nclose(centerOfMass.z, 0, 1e-12));
    const compiled = compiler.model.compile(ref);
    assert.ok(compiled.success);
    assert.deepEqual(compiled.value.model.properties, answer.value);
  }
});

test.each([8, 16])("reads %i painted models for skins before completing their public bodies", (count) => {
  const runs: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute") runs.push(name);
    },
  });
  const executions = (query: string): number => runs.filter((name) => name === query).length;
  const models = Array.from({ length: count }, (_, i): IAutoMoviePartModel => ({
    type: "part-model",
    id: "block-" + i,
    root: { part: { ...BLOCK, element: { ...BLOCK.element, weight: { type: "measured", kg: i + 1 } } } },
  }));
  assert.ok(compiler.parts.replace(models).success);
  assert.ok(compiler.add(createBarrierStaging()).success);
  const asked = { staging: "barrier", body: "barrier", interval: { start: 0.5, end: 1 } };
  for (const { id } of models) {
    const input = { ...asked, model: { target: "part-model", id } } as const;
    const tracks = compiler.staging.skins(input);
    assert.ok(tracks.success);
    assert.deepEqual(tracks.value, []);
    assert.deepEqual(compiler.staging.skins(input), tracks);
  }
  assert.equal(executions("stagingCompilation.skins.model"), count);
  assert.equal(executions("partModel.appearance"), count);
  assert.equal(executions("partModel.bodyMass"), 0);
  assert.equal(executions("partModel.finishMass"), 0);
  assert.equal(executions("partModel.mass"), 0);
  for (const [i, { id }] of models.entries()) {
    const display = compiler.parts.appearance(id);
    assert.ok(display.success && display.value.body !== null);
    assert.equal(display.value.body.mass, i + 1);
    const scene = compiler.model.product({ target: "part-model", id }, { type: "scene" });
    assert.ok(scene.success);
    assert.deepEqual(scene.value, display.value);
  }
  assert.equal(executions("partModel.compile"), count);
  assert.equal(executions("partModel.finishMass"), count);
  assert.equal(executions("partModel.mass"), 0);
});

test.each([8, 16])("prepares and reads %i declared mesh drawings by reference without weighing them", (count) => {
  const positions = [
    -0.1, -0.1, -0.1, 0.1, -0.1, -0.1, 0.1, 0.1, -0.1, -0.1, 0.1, -0.1,
    -0.1, -0.1, 0.1, 0.1, -0.1, 0.1, 0.1, 0.1, 0.1, -0.1, 0.1, 0.1,
  ];
  const indices = [
    0, 3, 2, 0, 2, 1,
    4, 5, 6, 4, 6, 7,
    0, 1, 5, 0, 5, 4,
    3, 7, 6, 3, 6, 2,
    0, 4, 7, 0, 7, 3,
    1, 2, 6, 1, 6, 5,
  ];
  const meshModel = (id: string, stretch = 1, high = false): IAutoMoviePartModel => ({
    type: "part-model", id,
    root: { ...(high && { detail: "high" as const }), part: {
      type: "leaf",
      element: {
        shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
        weight: { type: "measured", kg: 2 },
        color: "#808080",
        roughness: 0.5,
      },
      drawing: { type: "mesh", mesh: {
        positions: positions.map((value) => value * stretch), indices: indices.slice(), normals: null, uvs: null, skin: null,
      } },
      ports: { base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" } },
    } },
  });
  const runs: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute") runs.push(name);
    },
  });
  const ids = Array.from({ length: count }, (_, i) => "mesh-" + i);
  assert.ok(compiler.parts.replace(ids.map((id) => meshModel(id))).success);
  const countOf = (name: string): number => runs.filter((one) => one === name).length;
  const weighed = (): number[] =>
    ["partModel.bodyMass", "partModel.finishMass", "partModel.mass"].map(countOf);
  const freshRuns: string[] = [];
  using fresh = new AutoMovieCompiler({
    capacity: 0,
    observe({ type, name }) {
      if (type === "execute") freshRuns.push(name);
    },
  });
  assert.ok(fresh.parts.replace(ids.map((id) => meshModel(id))).success);
  for (const id of ids) {
    const ref = { type: "reference", target: "part-model", id } as const;
    const fixed = compiler.model.product(ref, { type: "fixedParts" });
    assert.ok(fixed.success, JSON.stringify(fixed.success ? [] : fixed.errors));
    assert.ok(fixed.value !== null && fixed.value.length === 1);
    const part = fixed.value[0]!;
    const prepared = compiler.model.prepare(ref, { tables: ["mesh"], sites: [] });
    assert.ok(prepared.success && prepared.value !== null);
    try {
      const read = prepared.value.read({ type: "mesh", part, state: {} });
      assert.ok(read.success && read.value !== null, JSON.stringify(read.success ? [] : read.errors));
      const meshPositions = [...read.value.mesh.positions];
      assert.ok(meshPositions.length > 0 && meshPositions.length % 3 === 0);
      const corners = new Set<string>();
      for (let i = 0; i < meshPositions.length; i += 3) {
        const x: number = meshPositions[i]!;
        const y: number = meshPositions[i + 1]!;
        const z: number = meshPositions[i + 2]!;
        assert.ok(nclose(Math.abs(x), 0.1, 1e-12), String(x));
        assert.ok(nclose(Math.abs(y), 0.1, 1e-12), String(y));
        assert.ok(nclose(Math.abs(z), 0.1, 1e-12), String(z));
        corners.add(`${x},${y},${z}`);
      }
      assert.equal(corners.size, 8);
      const meshIndices = read.value.mesh.indices;
      if (meshIndices === null) assert.equal(meshPositions.length / 9, 12);
      else {
        assert.equal(meshIndices.length, 36);
        for (const index of meshIndices)
          assert.ok(Number.isInteger(index) && index >= 0 && index < meshPositions.length / 3);
      }
      const normals = read.value.mesh.normals;
      assert.ok(normals !== null);
      assert.equal(normals.length, meshPositions.length);
      for (let i = 0; i < normals.length; i += 3) {
        const x: number = normals[i]!;
        const y: number = normals[i + 1]!;
        const z: number = normals[i + 2]!;
        assert.equal([x, y, z].filter((value) => Math.abs(value) === 1).length, 1);
        assert.equal([x, y, z].filter((value) => value === 0).length, 2);
      }
      assert.deepEqual(read.value.mesh.uvs, null);
      assert.deepEqual(weighed(), [0, 0, 0]);
      const freshFixed = fresh.model.product(ref, { type: "fixedParts" });
      const freshPrepared = fresh.model.prepare(ref, { tables: ["mesh"], sites: [] });
      assert.ok(freshFixed.success && freshPrepared.success && freshPrepared.value !== null);
      try {
        const freshRead = freshPrepared.value.read({ type: "mesh", part: freshFixed.value[0]!, state: {} });
        assert.deepEqual(read, freshRead);
        assert.deepEqual(prepared.value.read({ type: "mesh", part, state: {} }), read);
        assert.deepEqual(weighed(), [0, 0, 0]);
        assert.deepEqual(freshRuns.filter((name) =>
          ["partModel.bodyMass", "partModel.finishMass", "partModel.mass"].includes(name)), []);
      } finally {
        freshPrepared.value.close();
      }
    } finally {
      prepared.value.close();
    }
  }
  runs.length = 0;
  const properties = compiler.model.product({ type: "reference", target: "part-model", id: ids[0]! }, { type: "properties" });
  assert.ok(properties.success && properties.value !== null);
  assert.ok(nclose(properties.value.mass, 2, 1e-12));
  for (const value of [properties.value.centerOfMass.x, properties.value.centerOfMass.y, properties.value.centerOfMass.z])
    assert.ok(nclose(value, 0, 1e-12));
  const { xx, yy, zz, xy, xz, yz } = properties.value.inertia;
  for (const diagonal of [xx, yy, zz]) assert.ok(nclose(diagonal, (2 * 0.2 * 0.2) / 6, 1e-12), String(diagonal));
  for (const cross of [xy, xz, yz]) assert.ok(nclose(cross, 0, 1e-12));
  assert.equal(countOf("partModel.mass"), 1);
  assert.equal(countOf("partModel.finishMass"), 1);
  assert.equal(countOf("partModel.bodyMass"), 0);
  const after = runs.length;
  assert.deepEqual(
    compiler.model.product({ type: "reference", target: "part-model", id: ids[0]! }, { type: "properties" }),
    properties,
  );
  assert.equal(runs.length, after);

  // The zero-capacity session must keep a published mesh usable even after its source disappears.
  const id = ids[0]!;
  const ref = { type: "reference", target: "part-model", id } as const;
  const parts = fresh.model.product(ref, { type: "fixedParts" });
  assert.ok(parts.success && parts.value?.length === 1);
  const request = { type: "mesh", part: parts.value[0]!, state: {} } as const;
  const options = { tables: ["mesh"], sites: [] } as const;
  // A low-detail read draws the physical box even when only the authored mesh changes.
  const low = fresh.model.prepare(ref, options);
  assert.ok(low.success && low.value);
  try {
    const baseline = low.value.read(request);
    assert.ok(baseline.success && baseline.value);
    assert.equal(baseline.value.mesh.positions.length, 24 * 3);
    assert.ok(fresh.parts.replace([meshModel(id, 2)]).success);
    const changed = fresh.model.prepare(ref, options);
    assert.ok(changed.success && changed.value);
    try {
      assert.deepEqual(changed.value.read(request), baseline);
      assert.deepEqual(low.value.read(request), baseline);
    } finally {
      changed.value.close();
    }
  } finally {
    low.value.close();
  }
  assert.ok(fresh.parts.replace([meshModel(id, 1, true)]).success);
  const retained = fresh.model.prepare(ref, options);
  assert.ok(retained.success && retained.value);
  try {
    const initial = retained.value.read(request);
    assert.ok(initial.success && initial.value);
    assert.deepEqual([...initial.value.mesh.positions], positions);
    assert.ok(fresh.parts.replace([]).success);
    const missing = fresh.model.prepare(ref, options);
    assert.ok(!missing.success && missing.errors.length > 0);
    assert.deepEqual(retained.value.read(request), initial);
    for (const scale of [2, 1]) {
      assert.ok(fresh.parts.replace([meshModel(id, scale, true)]).success);
      const next = fresh.model.prepare(ref, options);
      assert.ok(next.success && next.value);
      try {
        const sample = next.value.read(request);
        assert.ok(sample.success && sample.value);
        assert.deepEqual([...sample.value.mesh.positions], positions.map((value) => scale * value));
        if (scale === 1) assert.deepEqual(sample, initial);
        else {
          assert.notDeepEqual(sample, initial);
          for (const coordinate of sample.value.mesh.positions)
            assert.ok(nclose(Math.abs(coordinate), 0.2, 1e-12));
        }
        assert.deepEqual(retained.value.read(request), initial);
      } finally {
        next.value.close();
      }
    }
    assert.deepEqual(freshRuns.filter((name) =>
      ["partModel.bodyMass", "partModel.finishMass", "partModel.mass"].includes(name)), []);
    fresh.close();
    assert.deepEqual(retained.value.read(request), initial);
  } finally {
    retained.value.close();
  }
});

test("nested part-model mass products keep link coordinates and weigh once", () => {
  const runs: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) {
      if (type === "execute") runs.push(name);
    },
  });
  const countOf = (name: string): number => runs.filter((one) => one === name).length;
  const leaf = (kg: number, ports: IAutoMoviePartLeaf["ports"]): IAutoMoviePartLeaf => ({
    type: "leaf",
    element: {
      shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
      weight: { type: "measured", kg },
      color: "#808080",
      roughness: 0.5,
    },
    ports,
  });
  const child: IAutoMoviePartModel = {
    type: "part-model", id: "nested-child",
    root: { part: leaf(2, {
      seat: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
    }) },
  };
  const parent: IAutoMoviePartModel = {
    type: "part-model", id: "nested-parent",
    root: { part: {
      type: "assembly", base: "base", ports: {},
      uses: {
        base: { part: leaf(1, {
          mount: { frame: { xyz: [0.5, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        }) },
        child: { part: { type: "reference", target: "part-model", id: "nested-child" } },
      },
      joins: {
        mount: { type: "fixed", from: { use: "base", name: "mount" }, to: { use: "child", name: "seat" } },
      },
    } },
  };
  assert.ok(compiler.parts.replace([child, parent]).success);
  const ref = { type: "reference", target: "part-model", id: parent.id } as const;
  using fresh = new AutoMovieCompiler({ capacity: 0 });
  assert.ok(fresh.parts.replace([child, parent]).success);
  const masses = compiler.model.product(ref, { type: "masses" });
  assert.ok(masses.success && masses.value !== null);
  assert.deepEqual(Object.values(masses.value).sort((a, b) => a - b), [1, 2]);
  assert.deepEqual(masses, fresh.model.product(ref, { type: "masses" }));
  const moments = compiler.model.product(ref, { type: "moments" });
  assert.ok(moments.success && moments.value !== null);
  assert.equal(Object.keys(moments.value).length, 2);
  const freshMoments = fresh.model.product(ref, { type: "moments" });
  assert.ok(freshMoments.success && freshMoments.value !== null);
  assert.deepEqual(moments, freshMoments);
  const byMass = Object.values(moments.value).sort((left, right) => left.mass - right.mass);
  assert.equal(byMass.length, 2);
  assert.ok(nclose(byMass[0]!.mass, 1, 1e-12));
  assert.deepEqual(byMass[0]!.centerOfMass, { x: 0, y: 0, z: 0 });
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(nclose(byMass[0]!.inertia[axis], 0.08 / 12, 1e-12), `base moment ${axis}`);
  assert.ok(nclose(byMass[0]!.inertiaRotation.x, 0, 1e-12));
  assert.ok(nclose(byMass[0]!.inertiaRotation.y, 0, 1e-12));
  assert.ok(nclose(byMass[0]!.inertiaRotation.z, 0, 1e-12));
  assert.ok(nclose(byMass[0]!.inertiaRotation.w, 1, 1e-12));
  assert.ok(nclose(byMass[1]!.mass, 2, 1e-12));
  assert.deepEqual(byMass[1]!.centerOfMass, { x: 0.5, y: 0, z: 0 });
  for (const axis of ["x", "y", "z"] as const)
    assert.ok(nclose(byMass[1]!.inertia[axis], 2 * 0.08 / 12, 1e-12), `child moment ${axis}`);
  assert.ok(nclose(byMass[1]!.inertiaRotation.x, 0, 1e-12));
  assert.ok(nclose(byMass[1]!.inertiaRotation.y, 0, 1e-12));
  assert.ok(nclose(byMass[1]!.inertiaRotation.z, 0, 1e-12));
  assert.ok(nclose(byMass[1]!.inertiaRotation.w, 1, 1e-12));
  const properties = compiler.model.product(ref, { type: "properties" });
  assert.ok(properties.success && properties.value !== null);
  assert.ok(nclose(properties.value.mass, 3, 1e-12));
  assert.ok(nclose(properties.value.centerOfMass.x, 1 / 3, 1e-12));
  assert.ok(nclose(properties.value.centerOfMass.y, 0, 1e-12));
  assert.ok(nclose(properties.value.centerOfMass.z, 0, 1e-12));
  const { xx, yy, zz, xy, xz, yz } = properties.value.inertia;
  assert.ok(nclose(xx, 0.02, 1e-12), String(xx));
  assert.ok(nclose(yy, 0.02 + 1 / 6, 1e-12), String(yy));
  assert.ok(nclose(zz, 0.02 + 1 / 6, 1e-12), String(zz));
  for (const cross of [xy, xz, yz]) assert.ok(nclose(cross, 0, 1e-12));
  assert.equal(countOf("partModel.mass"), 1);
  assert.equal(countOf("partModel.finishMass"), 1);
  assert.equal(countOf("partModel.bodyMass"), 0);
  assert.deepEqual(properties, fresh.model.product(ref, { type: "properties" }));
  const after = runs.length;
  assert.deepEqual(compiler.model.product(ref, { type: "properties" }), properties);
  assert.equal(runs.length, after);

  runs.length = 0;
  const scene = compiler.model.product(ref, { type: "scene" });
  assert.ok(scene.success && scene.value.body !== null);
  const freshScene = fresh.model.product(ref, { type: "scene" });
  assert.ok(freshScene.success && freshScene.value.body !== null);
  assert.deepEqual(scene, freshScene);
  assert.ok(scene.value.body.centerOfMass !== null);
  assert.ok(nclose(scene.value.body.mass, 3, 1e-12));
  assert.ok(nclose(scene.value.body.centerOfMass.x, 1 / 3, 1e-12));
  assert.equal(countOf("partModel.bodyMass"), 1);
  assert.equal(countOf("partModel.mass"), 0);
  assert.equal(countOf("partModel.finishMass"), 1);
});

test.each(["pilot", "bore"] as const)("a mounted wheel with a %s hub publishes its rolling radius through the rig reader (#8795)", (role) => {
  const fit = (kind: "pilot" | "bore") => ({
    spec: "axle",
    role: kind,
    radius: kind === "pilot" ? 0.02 : 0.0204,
    clearance: [0, 0.0005] as const,
  });
  const wheel = (mark: number | null): IAutoMoviePartModel => ({
    type: "part-model",
    id: "wheel",
    root: {
      part: {
        type: "leaf",
        element: {
          shape: { type: "cylinder", radius: 0.2, height: 0.1 },
          weight: { type: "measured", kg: 4 },
          color: "#222222",
          roughness: 0.9,
        },
        ports: {
          hub: { ...BLOCK.ports.base!, fit: fit(role) },
          tread: BLOCK.ports.base!,
          ...(mark === null ? {} : {
            mark: { frame: { xyz: [mark, 0.05, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
          }),
        },
      },
    },
  });
  const vehicle: IAutoMoviePartModel = {
    type: "part-model",
    id: "vehicle",
    root: {
      part: {
        type: "assembly",
        base: "body",
        uses: {
          body: {
            part: {
              ...BLOCK,
              ports: {
                axle: {
                  accepts: "both",
                  frame: { xyz: [0.2, 0.2, 0], xyzw: [0, 0, Math.SQRT1_2, Math.SQRT1_2] },
                  fit: fit(role === "pilot" ? "bore" : "pilot"),
                },
              },
            },
          },
          tyre: { part: { type: "reference", target: "part-model", id: "wheel" } },
        },
        joins: {
          spin: {
            type: "hinge", range: "endless", drive: "independent",
            from: { use: "body", name: "axle" }, to: { use: "tyre", name: "hub" },
          },
        },
        bands: {
          road: {
            at: { use: "tyre", name: "tread" }, axis: { joint: "spin" },
            radius: { use: "tyre", name: "mark" }, interval: [-0.05, 0.05],
            coaxialGap: 0.001, coaxialAngle: 0.1, material: "rubber",
          },
        },
      },
    },
  };
  const key = { target: "part-model", id: vehicle.id } as const;
  const live = openRig();
  try {
    for (const [i, mark] of [0.2, 0.19, null, 0.2].entries()) {
      const models = [vehicle, wheel(mark)];
      assert.ok(live.session.database.submit("", i === 0 ? models : { update: [wheel(mark)] }).success);
      const reference = { ...key, type: "reference" } as const;
      const bands = live.view.model.product(reference, { type: "rollingBands" });
      const answer = live.reader(live.view, key);
      const builds = live.count("partModel.forms");
      assert.equal(builds, 2);
      assert.deepEqual(live.reader(live.view, key), answer);
      assert.equal(live.count("partModel.forms"), builds);
      const fresh = openRig(0);
      try {
        assert.ok(fresh.session.database.submit("", models).success);
        assert.deepEqual(answer, fresh.reader(fresh.view, key));
        assert.deepEqual(bands, fresh.view.model.product(reference, { type: "rollingBands" }));
      } finally {
        fresh.session.database.close();
      }
      if (mark === null) {
        assert.ok(!bands.success && bands.errors.some(({ kind }) => kind === "reference"));
        assert.ok(!answer.success && answer.value !== null);
        assert.ok(answer.errors.some((error) => error.kind === "reference" && error.value === "mark"));
        assert.ok(!answer.value.sites?.some((site) => site.id.endsWith("#tread")));
        continue;
      }
      assert.ok(answer.success, JSON.stringify(answer.success ? [] : answer.errors));
      assert.ok(bands.success);
      assert.equal(bands.value.road!.material, "rubber");
      assert.deepEqual(bands.value.road!.interval, [-0.05, 0.05]);
      assert.ok(nclose(bands.value.road!.radius, mark, 1e-12));
      const site = answer.value.sites?.find((one) => one.id.endsWith("#tread"));
      assert.ok(site && site.rolls && site.on.type === "link");
      const linkId = site.on.id;
      const link = answer.value.links.find((one) => one.id === linkId);
      const tread = link?.solids.find((one) => one.id === site.id);
      assert.ok(tread?.kind === "cylinder");
      assert.equal(tread.material, "rubber");
      assert.ok(nclose(tread.radius, mark, 1e-12));
      assert.ok(nclose(tread.halfLength, 0.05, 1e-12));
    }
  } finally {
    live.session.database.close();
  }
});

test.each([8, 16])("shares of a referenced assembly follow each of %i enclosing budgets", (n) => {
  const leaf = (share: number): IAutoMoviePartLeaf => ({
    ...BLOCK,
    element: { ...BLOCK.element, weight: { type: "allocated", share } },
    ports: {
      ...BLOCK.ports,
      top: { frame: { xyz: [0, 0.5, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
    },
  });
  const inner: IAutoMoviePartAssembly = {
    type: "assembly", base: "low",
    uses: { low: { part: leaf(1) }, high: { part: leaf(3) } },
    joins: { seat: { type: "fixed", from: { use: "low", name: "top" }, to: { use: "high", name: "base" } } },
    ports: { base: { use: "low", name: "base" } },
  };
  const outer = (id: string, totalKg: number, inline: boolean): IAutoMoviePartModel => ({
    type: "part-model", id,
    root: { part: {
      type: "assembly", base: "low", totalKg,
      uses: {
        low: { part: leaf(1) },
        barrel: { part: inline ? inner : { type: "reference", target: "part-model", id: "inner" } },
      },
      joins: { seat: { type: "fixed", from: { use: "low", name: "top" }, to: { use: "barrel", name: "base" } } },
      ports: {},
      balance: { at: { use: "low", name: "base" }, offset: 0.35, against: ["barrel"] },
    } },
  });
  using compiler = new AutoMovieCompiler();
  const parents = Array.from({ length: n }, (_, i) => outer("p" + i, 3 * (i + 1), false));
  assert.ok(compiler.parts.replace([{ type: "part-model", id: "inner", root: { part: inner } }, ...parents]).success);
  const read = (id: string) => compiler.model.product({ target: "part-model", id }, { type: "masses" });
  const standalone = read("inner");
  assert.ok(!standalone.success);
  for (const [i, parent] of parents.entries()) {
    using fresh = new AutoMovieCompiler({ capacity: 0 });
    assert.ok(fresh.parts.replace([outer(parent.id, 3 * (i + 1), true)]).success);
    const expected = fresh.model.product({ target: "part-model", id: parent.id }, { type: "masses" });
    assert.ok(expected.success, JSON.stringify(expected.success || expected.errors));
    const result = read(parent.id);
    assert.deepEqual(result, expected);
    assert.ok(result.success);
    for (const [name, kg] of Object.entries({ "low:low": 1.8, "barrel:low:low": 0.3, "barrel:high:high": 0.9 }))
      assert.ok(nclose(result.value[name]!, kg * (i + 1), 1e-12));
    assert.deepEqual(read(parent.id), expected);
  }
  assert.deepEqual(read("inner"), standalone);
});

const tank = (density: number | undefined, rest: number, color = "#808080", width = 0.2, share = 0.5): IAutoMoviePartModel => ({
  type: "part-model",
  id: source.id,
  root: {
    part: {
      type: "assembly",
      base: "vessel",
      uses: { vessel: { part: {
        ...BLOCK,
        element: { ...BLOCK.element, color, shape: { type: "box", width, height: 0.2, depth: 0.2 } },
      } } },
      joins: {},
      rig: { channels: [{ id: "level", unit: "share", range: { least: 0, most: 1 }, rest }] },
      outputs: [{
        channel: "level", factor: 1,
        to: { type: "fill", part: "vessel", share, ...(density !== undefined && { density }) },
      }],
    },
  },
});

describe("partModelProvider form edits", () => {
  const pad = (height: number, x: number, width = 0.2): IAutoMoviePartModel => ({
    type: "part-model", id: "pad",
    root: { part: {
      ...BLOCK,
      element: { ...BLOCK.element, shape: { type: "box", width, height: 0.2, depth: 0.2 } },
      sites: {
        mark: { frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
      },
      form: {
        control: "press",
        rows: [
          { at: 0 },
          { at: 1, shape: { type: "box", width: 0.2, height, depth: 0.2 }, sites: { mark: [x, 0, 0] } },
        ],
      },
    } },
  });
  const parent: IAutoMoviePartModel = {
    type: "part-model", id: "press",
    root: { part: {
      type: "assembly", base: "pad", joins: {},
      uses: { pad: { part: { type: "reference", target: "part-model", id: "pad" } } },
      controls: { lift: { use: "pad", name: "press" } },
      sites: { point: { use: "pad", name: "mark" } },
    } },
  };
  const ref = { type: "reference", target: "part-model", id: parent.id } as const;
  const selection = { tables: ["mesh", "site"], sites: ["point"] } as const;
  const placement = {
    translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
  };

  function sample(reader: IAutoMovieModelReader, part: string, at: number) {
    const state = { "pad:press": [at] };
    return reader.batch([
      { type: "mesh", part, state },
      { type: "site", id: "point", state, placement },
    ]);
  }

  test("a named leaf revises a drawing and a site independently while its old reader stays valid", () => {
    const runs: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) { if (type === "execute") runs.push(name); },
    });
    const initial = pad(0.4, 0.06);
    assert.ok(compiler.replace([parent, initial]).success);
    const first = compiler.model.compile(ref);
    assert.ok(first.success);
    const part = first.value.model.parts[0]!.id;
    const kept = compiler.model.prepare(first.value, selection);
    assert.ok(kept.success);
    const before = sample(kept.value, part, 1);
    const keys: string[] = [];
    const revisions = [[0.4, 0.06, 0], [0.4, 0.08, 0], [0.6, 0.08, 1], [0.4, 0.06, 0]] as const;
    for (const [height, x, newShapes] of revisions) {
      runs.length = 0;
      const leaf = pad(height, x);
      assert.ok(compiler.update(leaf).success);
      using cold = new AutoMovieCompiler({ capacity: 0 });
      assert.ok(cold.replace([parent, leaf]).success);
      const published = compiler.model.compile(ref);
      const fresh = cold.model.compile(ref);
      assert.ok(published.success && fresh.success);
      assert.deepEqual(published, fresh);
      assert.deepEqual(compiler.model.product(ref, { type: "sites" }), cold.model.product(ref, { type: "sites" }));
      assert.deepEqual(compiler.model.product(ref, { type: "statedRig" }), cold.model.product(ref, { type: "statedRig" }));
      assert.equal(runs.filter((name) => name === "partModel.forms").length, newShapes);
      keys.push(published.value.key);
      const live = compiler.model.prepare(ref, selection);
      const baseline = cold.model.prepare(fresh.value, selection);
      assert.ok(live.success && baseline.success);
      runs.length = 0;
      for (const at of [1, 0, 0.5, 1]) {
        const read = sample(live.value, part, at);
        assert.deepEqual(read, sample(baseline.value, part, at));
        const [mesh, site] = read;
        assert.ok(mesh.success && site.success, JSON.stringify(read.map((one) => one.success ? [] : one.errors)));
        const positions = mesh.value.mesh.positions;
        let top = -Infinity;
        for (let i = 1; i < positions.length; i += 3) top = Math.max(top, positions[i]!);
        assert.ok(nclose(top, (1 - at) * 0.1 + at * height / 2, 1e-7), String(top));
        assert.ok(nclose(site.value.frame.translation.x, at * x, 1e-12));
        assert.ok(nclose(site.value.frame.translation.y, (1 - at) * 0.1, 1e-12));
      }
      assert.deepEqual(sample(kept.value, part, 1), before);
      assert.deepEqual(runs, []);
    }
    assert.equal(new Set(keys).size, 3);
    assert.equal(keys[0], keys[3]);
    compiler.close();
    assert.deepEqual(sample(kept.value, part, 1), before);
  });

  test.each([4, 8])("rest measurements survive %i changes of a non-rest row", (count) => {
    const runs: string[] = [];
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) { if (type === "execute") runs.push(name); },
    });
    const part = parent.root.part;
    assert.ok(part.type === "assembly");
    const vessel: IAutoMoviePartModel = {
      ...parent,
      root: { part: {
        ...part,
        rig: { channels: [{ id: "level", unit: "share", range: { least: 0, most: 1 }, rest: 0 }] },
        outputs: [{ channel: "level", factor: 1, to: { type: "fill", part: "pad", share: 0.5, density: 1000 } }],
      } },
    };
    assert.ok(compiler.replace([vessel, pad(0.4, 0.06), tank(1000, 0)]).success);
    const rest = compiler.model.product(ref, { type: "restExtent" });
    const solids = compiler.model.product(ref, { type: "solids" });
    const mass = compiler.model.product(ref, { type: "masses" });
    const fills = compiler.model.product(ref, { type: "fills" });
    const other = compiler.model.product(source, { type: "restExtent" });
    assert.ok(rest.success && solids.success && mass.success && other.success && fills.success);
    assert.equal(fills.value.length, 1);
    const countRuns = (name: string) => runs.filter((run) => run === name).length;
    assert.equal(countRuns("partModel.measureFills"), 1);
    runs.length = 0;
    for (let i = 1; i <= count; ++i) {
      assert.ok(compiler.update(pad(0.4 + 0.01 * i, 0.06)).success);
      assert.deepEqual(compiler.model.product(ref, { type: "restExtent" }), rest);
      assert.deepEqual(compiler.model.product(ref, { type: "solids" }), solids);
      assert.deepEqual(compiler.model.product(ref, { type: "masses" }), mass);
      assert.deepEqual(compiler.model.product(ref, { type: "fills" }), fills);
      const completed = runs.length;
      assert.deepEqual(compiler.model.product(source, { type: "restExtent" }), other);
      assert.deepEqual(compiler.model.product(ref, { type: "restExtent" }), rest);
      assert.equal(runs.length, completed);
    }
    assert.deepEqual({
      extent: countRuns("partModel.measureExtent"),
      fill: countRuns("partModel.measureFills"),
      appearance: countRuns("partModel.appearance"),
      forms: countRuns("partModel.forms"),
      compiled: countRuns("partModel.compile"),
    }, { extent: 0, fill: 0, appearance: 0, forms: count, compiled: 2 * count });
    const published = compiler.model.compile(ref);
    assert.ok(published.success);
    const geometry = published.value.model.parts[0]!.geometry;
    assert.ok(geometry.type === "mesh" && geometry.mesh.targets?.length);

    const wider = pad(0.4, 0.06, 0.3);
    assert.ok(compiler.update(wider).success);
    using cold = new AutoMovieCompiler({ capacity: 0 });
    assert.ok(cold.replace([vessel, wider]).success);
    const extent = compiler.model.product(ref, { type: "restExtent" });
    const liquid = compiler.model.product(ref, { type: "fills" });
    assert.ok(extent.success && liquid.success);
    assert.notDeepEqual(extent, rest);
    assert.notDeepEqual(liquid, fills);
    assert.deepEqual(extent, cold.model.product(ref, { type: "restExtent" }));
    assert.deepEqual(liquid, cold.model.product(ref, { type: "fills" }));
    assert.equal(countRuns("partModel.measureExtent"), 1);
    assert.equal(countRuns("partModel.measureFills"), 1);
  });
});

describe("partModelProvider fills, lines and beams", () => {
  test.each([8, 16])("only a physical consumer weighs each of %i dry or visual models", (size) => {
    const { session, view, count } = openRig();
    const models: IAutoMoviePartModel[] = Array.from({ length: size }, (_, i) => ({
      ...(i % 2 ? tank(undefined, 0) : { type: "part-model" as const, root: { part: BLOCK } }),
      id: `vessel-${i}`,
    }));
    try {
      assert.ok(session.database.submit("", models).success);
      const work = () => ["partModel.compile", "partModel.measureFills", "partModel.mass"]
        .map((name) => count(name));
      for (const { id } of models) {
        const ref = { ...source, id };
        const extent = view.model.product(ref, { type: "restExtent" });
        assert.ok(extent.success && extent.value);
        assert.deepEqual(view.model.product(ref, { type: "sites" }).value, []);
        assert.deepEqual(view.model.product(ref, { type: "joints" }).value, []);
        const fill = view.model.product(ref, { type: "fills" });
        assert.ok(fill.success);
        assert.deepEqual(fill.value, []);
      }
      const dry = work();
      using cold = new AutoMovieCompiler();
      assert.ok(cold.replace(models).success);
      for (const { id } of models) {
        const ref = { ...source, id };
        const physical = view.model.product(ref, { type: "properties" });
        assert.ok(physical.success && physical.value);
        assert.deepEqual(physical, cold.model.product(ref, { type: "properties" }));
        assert.deepEqual(view.model.product(ref, { type: "dimensions" }), cold.model.product(ref, { type: "dimensions" }));
        assert.deepEqual(view.model.product(ref, { type: "masses" }), cold.model.product(ref, { type: "masses" }));
        assert.deepEqual(view.model.product(ref, { type: "scene" }), cold.model.product(ref, { type: "scene" }));
      }
      assert.deepEqual([dry, work()], [[size, 0, 0], [size, 0, size]]);
    } finally {
      session.database.close();
    }
  });

  test("a publication keeps its loose fragment across a change of layout", () => {
    using compiler = new AutoMovieCompiler();
    const source = { type: "reference", target: "part-model", id: "panel" } as const;
    const panel = (id: string): IAutoMoviePartModel => ({
      type: "part-model",
      id: source.id,
      root: { part: {
        type: "assembly",
        base: "tile",
        joins: {},
        uses: { tile: { part: {
          ...BLOCK,
          element: {
            ...BLOCK.element,
            shape: {
              type: "pattern",
              element: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
              rule: {
                type: "lattice", step: { x: 1, y: 0, z: 0 }, row: { x: 0, y: 1, z: 0 },
                fill: { rows: 1, columns: 2 },
                loose: [[{ x: 0.5, y: -1 }, { x: 2, y: -1 }, { x: 2, y: 1 }, { x: 0.5, y: 1 }]],
              },
            },
          },
        } } },
        flight: { outcome: { fracture: 2 } },
        fragments: [{ id, uses: ["tile"], each: "loose" }],
      } },
    });
    const editions = ["chip", "split"].map((id) => {
      assert.ok(compiler.replace([panel(id)]).success);
      const published = compiler.model.compile(source);
      assert.ok(published.success, JSON.stringify(published.success ? [] : published.errors));
      const { model } = published.value;
      assert.equal(model.contact?.fracture, 2);
      assert.deepEqual(model.fractures, [{
        id: JSON.stringify([id, 0]), parts: [model.parts[1]!.id], affordances: [],
      }]);
      const layout = compiler.model.product(source, { type: "fractures" });
      assert.ok(layout.success);
      assert.deepEqual(layout.value, model.fractures);
      return published.value;
    });
    for (const publication of editions) {
      const reader = compiler.model.prepare(publication, { tables: ["broken"], sites: [] });
      assert.ok(reader.success);
      for (const energy of [1, 2]) {
        const answer: ReturnType<typeof reader.value.read<IAutoMovieModelBrokenRequest>> = reader.value.read({
          type: "broken", state: {}, hit: { energy, momentum: { x: 0, y: 0, z: -1 } },
        });
        assert.ok(answer.success);
        const split: IAutoMovieModelBrokenSample["split"] = answer.value.split;
        if (energy === 1) assert.equal(split, null);
        else {
          assert.ok(split?.remainder);
          assert.deepEqual(split.fragments.map(({ id }) => id), [publication.model.fractures[0]!.id]);
          assert.equal(split.fragments[0]!.model.parts.length, 1);
          assert.equal(split.remainder.parts.length, 1);
        }
      }
    }
  });

  test("animation rig reading skips fills and mass while standalone model fill products measure per density edit", () => {
    const { session, view, reader, count } = openRig();
    try {
      const dry: IAutoMoviePartModel = { type: "part-model", id: "dry", root: { part: BLOCK } };
      assert.ok(session.database.submit("", [dry, tank(1000, 0.5)]).success);
      assert.ok(reader(view, { ...source, id: dry.id }).success);
      assert.equal(count("partModel.fills"), 0);
      assert.equal(count("partModel.mass"), 0);
      const edits = [[1000, 0.5], [500, 0.5], [-1, 0.5], [1000, 0.5], [1000, 0], [500, 0]] as const;
      for (const [index, [density, rest]] of edits.entries()) {
        if (index > 0) assert.ok(session.database.submit("", { update: [tank(density, rest)] }).success);
        const rig = reader(view, source);
        assert.ok(rig.success);
        assert.equal(count("partModel.fills"), index);
        assert.equal(count("partModel.mass"), 0);
        assert.equal(rig.value.links[0]!.contents, undefined);
        const product = view.model.product(source, { type: "fills" });
        assert.equal(count("partModel.fills"), index + 1);
        assert.deepEqual(reader(view, source), rig);
        const cold = openRig(0);
        try {
          assert.ok(cold.session.database.submit("", [tank(density, rest)]).success);
          assert.deepEqual(cold.reader(cold.view, source), rig);
          assert.equal(cold.count("partModel.compile"), 1);
          assert.equal(cold.count("partModel.fills"), 0);
          assert.equal(cold.count("partModel.mass"), 0);
        } finally {
          cold.session.database.close();
        }
        const fresh = new AutoMovieCompiler({ capacity: 0 });
        try {
          assert.ok(fresh.replace([tank(density, rest)]).success);
          assert.deepEqual(product, fresh.model.product(source, { type: "fills" }));
        } finally {
          fresh.close();
        }
        if (density < 0) {
          assert.equal(product.success, false);
          assert.deepEqual(product.errors.map(({ kind }) => kind), ["range"]);
        } else {
          assert.ok(product.success);
          assert.equal(product.value.length, 1);
          const halfRow = product.value[0]!.rows.find(({ share }) => share === 0.5);
          assert.ok(halfRow !== undefined);
          assert.ok(nclose(halfRow.mass.mass, 0.004 * density, 1e-12));
          assert.ok(nclose(halfRow.mass.centerOfMass.y, -0.05, 1e-12));
        }
      }
    } finally {
      session.database.close();
    }
  });

  test("standalone fill products carry both bad fill fields in order through independent repairs while animation rig skips fills", () => {
    const { session, view, reader, count } = openRig();
    try {
      for (const [density, share, fields] of [
        // The compiler orders findings by their paths after resolving the declaration.
        [-1, 2, ["density", "share"]], [-1, 0.5, ["density"]], [1000, 2, ["share"]], [1000, 0.5, []],
      ] as const) {
        assert.ok(session.database.submit("", [tank(density, 0, "#808080", 0.2, share)]).success);
        const fillsBefore = count("partModel.fills");
        const rig = reader(view, source);
        assert.equal(count("partModel.fills"), fillsBefore);
        assert.equal(count("partModel.mass"), 0);
        // Structural fill share bounds still validate on compile, while density measurement belongs to `fills`.
        assert.equal(rig.success, share <= 1);
        const product = view.model.product(source, { type: "fills" });
        assert.equal(product.success, fields.length === 0);
        if (!product.success) {
          assert.deepEqual(product.errors.map(({ segments }) => segments.slice(-4)),
            fields.map((field) => ["outputs", 0, "to", field]));
        }
      }
    } finally {
      session.database.close();
    }
  });

  test("a purely visual fill adds no measurement or mass calculation to the animation rig", () => {
    const { session, view, reader, count } = openRig(0);
    try {
      assert.ok(session.database.submit("", [tank(undefined, 0)]).success);
      const rig = reader(view, source);
      assert.ok(rig.success);
      assert.equal(rig.value.links.length, 1);
      assert.equal(count("partModel.compile"), 1);
      assert.equal(count("partModel.fills"), 0);
      assert.equal(count("partModel.mass"), 0);
      assert.equal(count("partModel.bodyMass"), 0);
      assert.equal(count("partModel.finishMass"), 0);
    } finally {
      session.database.close();
    }
  });

  test("rest and paint edits reuse the room and its bounds while shape and density edits reach their measurements", () => {
    const { session, view, reader, count } = openRig();
    try {
      const counts: number[][] = [];
      for (const model of [
        tank(1000, 0), tank(1000, 0.5), tank(1000, 0.5, "#446688"),
        tank(500, 0.5, "#446688"), tank(500, 0.5, "#446688", 0.3),
      ]) {
        assert.ok(session.database.submit("", [model]).success);
        const fresh = openRig(0);
        try {
          assert.ok(fresh.session.database.submit("", [model]).success);
          assert.deepEqual(reader(view, source), fresh.reader(fresh.view, source));
          assert.deepEqual(view.model.product(source, { type: "restExtent" }),
            fresh.view.model.product(source, { type: "restExtent" }));
          assert.deepEqual(view.model.product(source, { type: "fills" }),
            fresh.view.model.product(source, { type: "fills" }));
        } finally {
          fresh.session.database.close();
        }
        counts.push([count("partModel.measureFills"), count("partModel.measureExtent")]);
      }
      assert.deepEqual(counts, [[1, 1], [1, 1], [1, 1], [2, 1], [3, 2]]);
    } finally {
      session.database.close();
    }
  });

  test("measures and caches part-model fills via measurePartFills and propagates findings", () => {
    const runs: string[] = [];
    const compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") runs.push(name);
      },
    });
    try {
      const tank = (density?: number): IAutoMoviePartAssembly => ({
        type: "assembly",
        base: "vessel",
        uses: { vessel: { part: BLOCK } },
        joins: {},
        rig: {
          channels: [{ id: "level", unit: "share", range: { least: 0, most: 1 }, rest: 0.5 }],
        },
        outputs: [
          {
            channel: "level",
            factor: 1,
            to: {
              type: "fill",
              part: "vessel",
              share: 0.5,
              ...(density !== undefined ? { density } : {}),
            },
          },
        ],
      });

      assert.ok(
        compiler.parts.replace([
          { type: "part-model", id: "water-tank", root: { part: tank(1000) } },
          { type: "part-model", id: "bad-tank", root: { part: tank(-1) } },
        ]).success,
      );

      runs.length = 0;
      const first = compiler.model.product(
        { type: "reference", target: "part-model", id: "water-tank" },
        { type: "fills" },
      );
      const second = compiler.model.product(
        { type: "reference", target: "part-model", id: "water-tank" },
        { type: "fills" },
      );
      assert.ok(first.success && second.success);
      assert.equal(first.value.length, 1);
      assert.equal(first.value[0]!.share, 0.5);
      const halfRow = first.value[0]!.rows.find(({ share }) => share === 0.5);
      assert.ok(halfRow !== undefined);
      assert.ok(nclose(halfRow.mass.mass, 4, 1e-12));
      assert.ok(nclose(halfRow.mass.centerOfMass.y, -0.05, 1e-12));
      // Warm repeat reuses the frozen cached fills record without re-executing.
      assert.equal(runs.filter((n) => n === "partModel.fills").length, 1);
      assert.ok(Object.isFrozen(first.value));
      assert.equal(second.value, first.value);

      // Invalid density surfaces the measurePartFills range error cleanly.
      const invalid = compiler.model.product(
        { type: "reference", target: "part-model", id: "bad-tank" },
        { type: "fills" },
      );
      assert.equal(invalid.success, false);
      assert.ok(invalid.errors.some((e) => e.kind === "range"));
    } finally {
      compiler.close();
    }
  });

  test("half-turn mount carries the fixed guide, flat width and reversed line end", () => {
    using compiler = new AutoMovieCompiler();
    const rigged: IAutoMoviePartAssembly = {
      type: "assembly", base: "fixed",
      uses: {
        fixed: { part: { ...BLOCK, ports: {
          ...BLOCK.ports,
          seat: { frame: { xyz: [0.6, 0, 0], xyzw: [0, 1, 0, 0] }, accepts: "both" },
          pivot: { frame: { xyz: [0.6, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        } } },
        moving: { part: BLOCK },
      },
      joins: { slide: {
        type: "slide", from: { use: "fixed", name: "pivot" }, to: { use: "moving", name: "base" },
        range: [0, 0.4], home: 0,
      } },
      ports: { mount: { use: "fixed", name: "seat" } },
      lines: {
        strap: {
          from: { at: { use: "fixed", name: "top" } }, to: { at: { use: "moving", name: "top" } },
          section: { width: 0.01, thickness: 0.002, across: { x: 0, y: 0, z: 1 } },
          color: "#333333", roughness: 0.7,
        },
        returnCord: {
          from: { at: { use: "moving", name: "base" } }, to: { at: { use: "fixed", name: "base" } },
          through: [{
            at: { at: { use: "fixed", name: "base" }, offset: [0.25, 0, 0] },
            round: { radius: 0.04, axis: { x: 0, y: 0, z: 1 }, side: { x: 0, y: -1, z: 0 } },
          }],
          radius: 0.005, color: "#333333", roughness: 0.7,
        },
      },
    };
    assert.ok(compiler.parts.replace([{
      type: "part-model", id: "guide", root: { part: rigged, slot: { demand: { mount: "mount" } } },
    }]).success);
    const lines = compiler.model.product({ target: "part-model", id: "guide" }, { type: "lines" });
    assert.ok(lines.success);
    const strap = lines.value.find(({ id }) => id === "strap")!;
    const cord = lines.value.find(({ id }) => id === "returnCord")!;
    const guide = cord.through![0]!;
    // The inverse seat sends (x,y,z) to (0.6-x,y,-z). Only directions omit the translation.
    assert.deepEqual([strap.from, strap.section?.across, cord.to, guide.at, guide.round?.axis, guide.round?.side], [
      { type: "part", part: null, at: { x: 0.6, y: 0.2, z: 0 } },
      { x: 0, y: 0, z: -1 },
      { type: "part", part: null, at: { x: 0.6, y: 0, z: 0 } },
      { type: "part", part: null, at: { x: 0.35, y: 0, z: 0 } },
      { x: 0, y: 0, z: -1 },
      { x: 0, y: -1, z: 0 },
    ]);
  });

  test("mounted pulley shifts the fixed line end once and keeps the slider end local", () => {
    const rigged: IAutoMoviePartAssembly = {
      type: "assembly", base: "postA",
      uses: {
        postA: { part: { ...BLOCK, ports: { ...BLOCK.ports,
          far: { frame: { xyz: [0.6, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        } } },
        postB: { part: BLOCK },
      },
      joins: {
        slide: {
          type: "slide", from: { use: "postA", name: "far" }, to: { use: "postB", name: "base" },
          range: [0, 0.4], home: 0,
        },
      },
      ports: { seat: { use: "postA", name: "far" } },
      lines: {
        cord: {
          from: { at: { use: "postA", name: "top" } }, to: { at: { use: "postB", name: "top" } },
          radius: 0.005, color: "#333333", roughness: 0.7,
        },
      },
    };
    using retained = new AutoMovieCompiler();
    const source = { target: "part-model", id: "pulley" } as const;
    const readers: { reader: IAutoMovieModelReader; x: number }[] = [];
    for (const mounted of [true, false, true]) {
      using fresh = new AutoMovieCompiler();
      for (const compiler of [retained, fresh]) {
        assert.ok(compiler.parts.replace([{
          type: "part-model", id: "pulley",
          root: { part: rigged, ...(mounted && { slot: { demand: { mount: "seat" } } }) },
        }]).success);
        const options = { tables: ["span"], sites: [] } as const;
        const direct = compiler.model.prepare(source, options);
        const published = compiler.model.compile(source);
        assert.ok(direct.success && published.success);
        const installed = compiler.model.prepare(published.value, options);
        assert.ok(installed.success);
        for (const reader of [direct.value, installed.value]) readers.push({ reader, x: mounted ? -0.6 : 0 });
      }
    }
    retained.close();
    for (const { reader, x } of readers) {
      for (const slide of [0.25, 0, 0.25]) {
        const answer = reader.read({ type: "span", line: "cord", state: { slide: [slide] } });
        assert.ok(answer.success);
        const { from, to, length } = answer.value.span;
        assert.deepEqual(from, { x, y: 0.2, z: 0 });
        assert.deepEqual(to, { x: x + 0.6, y: 0.2 + slide, z: 0 });
        assert.ok(nclose(length, slide ? 0.65 : 0.6, 1e-12));
      }
    }
  });

  test.each([8, 16])("forwards compiled lines and beams products from part-model declarations through %i span reads", (n) => {
    const events: string[] = [];
    const compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute" || type === "service") events.push(name);
      },
    });
    try {
      const farBlock: IAutoMoviePartLeaf = {
        ...BLOCK,
        ports: {
          ...BLOCK.ports,
          far: { frame: { xyz: [0.6, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
        },
      };
      const rigged: IAutoMoviePartAssembly = {
        type: "assembly",
        base: "postA",
        uses: {
          postA: { part: farBlock },
          postB: { part: BLOCK },
        },
        joins: {
          slide: {
            type: "slide",
            from: { use: "postA", name: "far" },
            to: { use: "postB", name: "base" },
            range: [0, 0.4],
            home: 0,
          },
        },
        lines: {
          cord: {
            from: { at: { use: "postA", name: "top" } },
            to: { at: { use: "postB", name: "top" } },
            radius: 0.005,
            color: "#333333",
            roughness: 0.7,
          },
        },
      };
      assert.ok(
        compiler.parts.replace([{ type: "part-model", id: "pulley", root: { part: rigged } }]).success,
      );
      const lines = compiler.model.product(
        { type: "reference", target: "part-model", id: "pulley" },
        { type: "lines" },
      );
      const beams = compiler.model.product(
        { type: "reference", target: "part-model", id: "pulley" },
        { type: "beams" },
      );
      assert.ok(lines.success, JSON.stringify(lines.success ? [] : lines.errors));
      assert.ok(beams.success, JSON.stringify(beams.success ? [] : beams.errors));
      assert.equal(lines.value.length, 1);
      assert.equal(lines.value[0]!.radius, 0.005);
      assert.deepEqual(beams.value, {});

      const ref = { target: "part-model", id: "pulley" } as const;
      const options = { tables: ["span"], sites: [] } as const;
      const original = compiler.model.prepare(ref, options);
      const publication = compiler.model.compile(ref);
      assert.ok(original.success && publication.success);
      assert.deepEqual(publication.value.model.spans, lines.value);
      const published = compiler.model.prepare(publication.value, options);
      assert.ok(published.success);
      const before = events.length;
      const request = { type: "span", line: "cord", state: { slide: [0] } } as const;
      for (let i = 0; i < n; ++i) {
        const value = i % 2 ? 0 : 0.25;
        const ask: IAutoMovieModelSpanRequest = { ...request, state: { slide: [value] } };
        const direct: IAutoMovieModelReader.IBatch<[typeof ask]>[0] = original.value.read(ask);
        assert.deepEqual(direct, published.value.read(ask));
        assert.ok(direct.success);
        assert.deepEqual(direct.value.span.from, { x: 0, y: 0.2, z: 0 });
        assert.equal(direct.value.span.to.x, 0.6);
        assert.ok(nclose(direct.value.span.length, value ? 0.65 : 0.6, 1e-12));
      }
      assert.equal(events.length, before);
      const missing = original.value.read({ ...request, line: "absent" });
      assert.ok(!missing.success);
      assert.deepEqual(missing, published.value.read({ ...request, line: "absent" }));
      const freedoms = compiler.model.product(
        { type: "reference", target: "part-model", id: "pulley" },
        { type: "freedoms" },
      );
      assert.ok(freedoms.success);
      assert.deepEqual(freedoms.value, { slide: 1 });
      const intact = compiler.model.product(
        { type: "reference", target: "part-model", id: "pulley" },
        { type: "fractures" },
      );
      assert.ok(intact.success);
      assert.deepEqual(intact.value, []);
    } finally {
      compiler.close();
    }
  });

  test("caches part-model restExtent and sites as frozen session queries across warm reads", () => {
    const runs: string[] = [];
    const compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") runs.push(name);
      },
    });
    try {
      const withSite: IAutoMoviePartLeaf = {
        ...BLOCK,
        sites: {
          topFace: {
            frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] },
            surface: { type: "point" },
          },
        },
      };
      assert.ok(
        compiler.parts.replace([{ type: "part-model", id: "crate", root: { part: withSite } }]).success,
      );
      const ref = { type: "reference", target: "part-model", id: "crate" } as const;

      runs.length = 0;
      const extent1 = compiler.model.product(ref, { type: "restExtent" });
      const extent2 = compiler.model.product(ref, { type: "restExtent" });
      const sites1 = compiler.model.product(ref, { type: "sites" });
      const sites2 = compiler.model.product(ref, { type: "sites" });

      assert.ok(extent1.success && extent2.success && sites1.success && sites2.success);
      assert.ok(nclose(extent1.value.min.x, -0.1, 1e-12) && nclose(extent1.value.max.x, 0.1, 1e-12));
      assert.equal(sites1.value.length, 1);
      assert.equal(sites1.value[0]!.id, "topFace");
      assert.equal(runs.filter((n) => n === "partModel.restExtent").length, 1);
      assert.equal(runs.filter((n) => n === "partModel.sites").length, 1);
      assert.ok(Object.isFrozen(extent1.value));
      assert.ok(Object.isFrozen(sites1.value));
      assert.equal(extent2.value, extent1.value);
      assert.equal(sites2.value, sites1.value);
    } finally {
      compiler.close();
    }
  });

  test("Prove mass work separately for each cold model product", () => {
    const makeAsymmetric = (topMass: number, density?: number): IAutoMoviePartModel => ({
      type: "part-model",
      id: "tower",
      root: {
        part: {
          type: "assembly",
          base: "lower",
          uses: {
            lower: {
              part: {
                type: "leaf",
                element: {
                  shape: { type: "box", width: 0.2, height: 0.2, depth: 0.2 },
                  weight: density !== undefined ? { type: "density", kgPerM3: density } : { type: "measured", kg: 2 },
                  color: "#808080",
                  roughness: 0.5,
                },
                ports: {
                  base: { frame: { xyz: [0, -0.1, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
                  top: { frame: { xyz: [0, 0.1, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
                },
                sites: {
                  pad: { frame: { xyz: [0, -0.1, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
                },
              },
            },
            upper: {
              part: {
                type: "leaf",
                element: {
                  shape: { type: "box", width: 0.2, height: 0.4, depth: 0.2 },
                  weight: { type: "measured", kg: topMass },
                  color: "#606060",
                  roughness: 0.5,
                },
                ports: {
                  base: { frame: { xyz: [0, -0.2, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
                },
              },
            },
          },
          joins: {
            hinge: {
              type: "hinge",
              from: { use: "lower", name: "top" },
              to: { use: "upper", name: "base" },
              range: [-45, 45],
            },
          },
          sites: { pad: { use: "lower", name: "pad" } },
          controls: { hinge: { joint: "hinge" } },
        },
      },
    });
    const ref = { target: "part-model", id: "tower" } as const;
    const unrelated: IAutoMoviePartModel = { type: "part-model", id: "other", root: { part: BLOCK } };

    // 1. Separate fresh cold sessions for non-mass products: zero partModel.mass executions.
    const checkDry = (
      label: string,
      readProduct: (compiler: AutoMovieCompiler) => ReturnType<AutoMovieCompiler["model"]["product"]>,
      checkValue?: (value: unknown, second: unknown) => void,
    ): void => {
      const runs: string[] = [];
      using compiler = new AutoMovieCompiler({
        observe({ type, name }) {
          if (type === "execute") runs.push(name);
        },
      });
      assert.ok(compiler.parts.replace([makeAsymmetric(6), unrelated]).success);
      const first = readProduct(compiler);
      assert.ok(first.success, JSON.stringify(first.success ? [] : first.errors));
      assert.equal(runs.filter((n) => n === "partModel.bodyMass").length, 0, label);
      assert.equal(runs.filter((n) => n === "partModel.mass").length, 0, label);
      assert.equal(runs.filter((n) => n === "partModel.compile").length, 1, label);

      const before = runs.length;
      const second = readProduct(compiler);
      assert.deepEqual(second, first);
      assert.equal(runs.length, before, label);
      checkValue?.(first.value, second.value);

      // Unrelated model edit causes zero recompilation of tower.
      assert.ok(compiler.parts.update({ ...unrelated, root: { part: { ...BLOCK, element: { ...BLOCK.element, color: "#111111" } } } }).success);
      const afterUnrelated = readProduct(compiler);
      assert.deepEqual(afterUnrelated, first);
      assert.equal(runs.filter((n) => n === "partModel.compile").length, 1, label);
    };

    checkDry("restExtent", (c) => c.model.product(ref, { type: "restExtent" }));
    checkDry("sites", (c) => c.model.product(ref, { type: "sites" }));
    checkDry("solids", (c) => c.model.product(ref, { type: "solids" }));
    checkDry(
      "freedoms",
      (c) => c.model.product(ref, { type: "freedoms" }),
      (first, second) => {
        assert.deepEqual(first, { hinge: 1 });
        assert.ok(Object.isFrozen(first));
        assert.equal(second, first);
      },
    );

    // 2. Separate fresh cold sessions for physical products: positive partModel.mass and exact hand-derived mass/CoM/inertia.
    // Lower box (0.2^3, 2 kg) centered at y = 0; upper box (0.2x0.4x0.2, 6 kg) stacked at y = 0.3.
    // M = 8 kg; y_cm = (2*0 + 6*0.3)/8 = 0.225 m.
    // I_lower = 2*(0.04+0.04)/12 = 1/75; parallel shift dy = -0.225 -> 2*0.225^2 = 0.10125.
    // I_upper_xz = 6*(0.16+0.04)/12 = 0.1, I_upper_y = 6*(0.04+0.04)/12 = 0.04; shift dy = 0.075 -> 6*0.075^2 = 0.03375.
    const expectedMass = 8;
    const expectedComY = 0.225;
    const expectedIxz = 1 / 75 + 0.10125 + 0.1 + 0.03375;
    const expectedIy = 1 / 75 + 0.04;

    const runPhysical = <T,>(
      label: string,
      expectedMassQuery: "partModel.bodyMass" | "partModel.mass",
      readProduct: (compiler: AutoMovieCompiler) => T,
    ): T => {
      const runs: string[] = [];
      using compiler = new AutoMovieCompiler({
        observe({ type, name }) {
          if (type === "execute") runs.push(name);
        },
      });
      assert.ok(compiler.parts.replace([makeAsymmetric(6)]).success);
      const answer = readProduct(compiler);
      for (const queryName of ["partModel.bodyMass", "partModel.mass"] as const) {
        assert.equal(
          runs.filter((n) => n === queryName).length,
          queryName === expectedMassQuery ? 1 : 0,
          `${label}: ${queryName}`,
        );
      }
      return answer;
    };

    // Model-level physical products run `partModel.mass` ("model") and never compute per-link rig tensors.
    const propsAnswer = runPhysical("properties", "partModel.mass", (c) => c.model.product(ref, { type: "properties" }));
    assert.ok(propsAnswer.success && propsAnswer.value !== null);
    assert.ok(nclose(propsAnswer.value.mass, expectedMass, 1e-12));
    assert.ok(nclose(propsAnswer.value.centerOfMass.y, expectedComY, 1e-12));
    assert.ok(nclose(propsAnswer.value.inertia.yy, expectedIy, 1e-12));
    assert.ok(nclose(propsAnswer.value.inertia.xx, expectedIxz, 1e-12));
    assert.ok(nclose(propsAnswer.value.inertia.zz, expectedIxz, 1e-12));
    assert.ok(nclose(propsAnswer.value.inertia.xy, 0, 1e-12));
    assert.ok(nclose(propsAnswer.value.inertia.xz, 0, 1e-12));
    assert.ok(nclose(propsAnswer.value.inertia.yz, 0, 1e-12));

    const massesAnswer = runPhysical("masses", "partModel.mass", (c) => c.model.product(ref, { type: "masses" }));
    assert.ok(massesAnswer.success);
    assert.equal(Object.values(massesAnswer.value).reduce((a, b) => a + b, 0), expectedMass);

    const momentsAnswer = runPhysical("moments", "partModel.mass", (c) => c.model.product(ref, { type: "moments" }));
    assert.ok(momentsAnswer.success);
    assert.equal(Object.keys(momentsAnswer.value).length, 2);

    // Body-only products (`scene`, `dimensions`, `parts.appearance`) run `partModel.bodyMass` ("body")
    // without computing 3x3 inertia tensors (`partModel.mass`).
    const sceneAnswer = runPhysical("scene", "partModel.bodyMass", (c) => c.model.product(ref, { type: "scene" }));
    assert.ok(sceneAnswer.success && sceneAnswer.value.body !== null);
    assert.ok(nclose(sceneAnswer.value.body.mass, expectedMass, 1e-12));
    assert.ok(sceneAnswer.value.body.centerOfMass !== null);
    assert.ok(nclose(sceneAnswer.value.body.centerOfMass.y, expectedComY, 1e-12));

    const dimensionsAnswer = runPhysical("dimensions", "partModel.bodyMass", (c) => c.model.product(ref, { type: "dimensions" }));
    assert.ok(dimensionsAnswer.success);
    assert.ok(nclose(dimensionsAnswer.value.mass ?? 0, expectedMass, 1e-12));

    const appearanceAnswer = runPhysical("parts.appearance", "partModel.bodyMass", (c) => c.parts.appearance("tower"));
    assert.ok(appearanceAnswer.success && appearanceAnswer.value.body !== null);
    assert.deepEqual(appearanceAnswer.value.body, sceneAnswer.value.body);

    // Pure geometric animation rig reading compiles with `mass: "omit"` and never triggers
    // `partModel.mass` / `partModel.bodyMass` / `partModel.finishMass` / `partModel.fills`,
    // while standalone physical `properties` still computes exact mass on demand.
    for (const order of ["rig-first", "properties-first"] as const) {
      const rigSession = openRig();
      try {
        assert.ok(rigSession.session.database.submit("", [makeAsymmetric(6)]).success);
        if (order === "properties-first") {
          const p = rigSession.view.model.product(ref, { type: "properties" });
          assert.ok(p.success && p.value !== null && nclose(p.value.mass, expectedMass, 1e-12));
        }
        const rigAnswer = rigSession.reader(rigSession.view, ref);
        assert.ok(rigAnswer.success);
        assert.equal(rigAnswer.value.links.length, 2);
        assert.equal(rigAnswer.value.joints?.length, 1);
        assert.equal(rigSession.count("partModel.mass"), order === "properties-first" ? 1 : 0, order);
        assert.equal(rigSession.count("partModel.bodyMass"), 0, order);
        assert.equal(rigSession.count("partModel.fills"), 0, order);
        if (order === "rig-first") {
          const p = rigSession.view.model.product(ref, { type: "properties" });
          assert.ok(p.success && p.value !== null && nclose(p.value.mass, expectedMass, 1e-12));
          assert.equal(rigSession.count("partModel.mass"), 1, order);
        }
        // Weight-only edit reuses the cached pure geometric animation rig without rebuilding `partModel.rig`.
        const rigRunsBefore = rigSession.count("partModel.rig");
        assert.ok(rigSession.session.database.submit("", { update: [makeAsymmetric(12)] }).success);
        const rigAfterWeightEdit = rigSession.reader(rigSession.view, ref);
        assert.ok(rigAfterWeightEdit.success);
        assert.equal(rigSession.count("partModel.rig"), rigRunsBefore, `${order}: rig cache reuse on weight edit`);
        assert.equal(rigSession.count("partModel.mass"), 1, `${order}: no mass work on rig read after weight edit`);
      } finally {
        rigSession.session.database.close();
      }
    }

    // 3. Edit + undo parity and invalid density finding preserved on both dry and physical reads.
    using live = new AutoMovieCompiler();
    using cold = new AutoMovieCompiler({ capacity: 0 });
    for (const topMass of [6, 10, 6]) {
      const model = makeAsymmetric(topMass);
      assert.ok(live.parts.replace([model]).success && cold.parts.replace([model]).success);
      assert.deepEqual(live.model.product(ref, { type: "properties" }), cold.model.product(ref, { type: "properties" }));
      assert.deepEqual(live.model.product(ref, { type: "freedoms" }), cold.model.product(ref, { type: "freedoms" }));
    }
    const invalid = makeAsymmetric(6, -100);
    assert.ok(live.parts.replace([invalid]).success && cold.parts.replace([invalid]).success);
    const badExtent = live.model.product(ref, { type: "restExtent" });
    assert.deepEqual(badExtent, cold.model.product(ref, { type: "restExtent" }));
    assert.equal(badExtent.success, false);
    assert.ok(badExtent.errors.some((e) => e.kind === "range"));
    const badProps = live.model.product(ref, { type: "properties" });
    assert.deepEqual(badProps, cold.model.product(ref, { type: "properties" }));
    assert.equal(badProps.success, false);
    assert.ok(badProps.errors.some((e) => e.kind === "range"));
  });

  test("a metallic edit splits shared finishes without reassembling the part or altering an old pin", (): void => {
    const leaf = (metallic: number): IAutoMoviePartLeaf => ({
      ...BLOCK,
      element: {
        ...BLOCK.element,
        color: "#114477",
        substance: { id: "alloy", appearance: { source: "sample", metallic: 0.4 } },
        metallic,
      },
    });
    const pair = (metallic: number): IAutoMoviePartModel => ({
      type: "part-model", id: "pair",
      root: { part: {
        type: "assembly", base: "low",
        uses: { low: { part: leaf(0) }, high: { part: leaf(metallic) } },
        joins: { seat: { type: "fixed", from: { use: "low", name: "top" }, to: { use: "high", name: "base" } } },
        ports: {},
      } },
    });
    let assemblies = 0;
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute" && name === "partModel.compile") ++assemblies;
      },
    });
    const ref = { type: "reference", target: "part-model", id: "pair" } as const;
    assert.ok(compiler.parts.replace([pair(1)]).success);
    const original = compiler.parts.appearance("pair");
    assert.ok(original.success);
    const pin = compiler.pin();
    try {
      for (const value of [1, 0.25, 0, 1]) {
        using fresh = new AutoMovieCompiler({ capacity: 0 });
        const input = pair(value);
        assert.ok(compiler.parts.replace([input]).success && fresh.parts.replace([input]).success);
        const answer = compiler.parts.appearance("pair");
        assert.ok(answer.success);
        assert.deepEqual(answer, fresh.parts.appearance("pair"));
        const { materials, parts } = answer.value;
        assert.deepEqual(
          Object.fromEntries(parts.map((part) => [
            part.id,
            materials.find((m) => m.id === part.material)?.metallic,
          ])),
          { "low:low": 0, "high:high": value },
        );
        assert.equal(materials.length, value === 0 ? 1 : 2);
        assert.deepEqual(compiler.model.product(ref, { type: "scene" }).value, answer.value);
      }
      assert.equal(assemblies, 1);
      assert.deepEqual(pin.parts.appearance("pair"), original);
    } finally {
      pin.release();
    }
  });

  test("a projected finish retains range findings and draws the corrected values", (): void => {
    using compiler = new AutoMovieCompiler();
    const input: IAutoMoviePartModel = {
      type: "part-model", id: "finish",
      root: { part: { ...BLOCK, element: {
        ...BLOCK.element, opacity: -1, roughness: 2, metallic: -3,
      } } },
    };
    assert.ok(compiler.parts.replace([input]).success);
    const result = compiler.parts.appearance(input.id);
    assert.ok(!result.success && result.value);
    assert.deepEqual(result.errors.map((error) => [error.kind, error.path]), [
      ["range", "$.root.element.metallic"],
      ["range", "$.root.element.opacity"],
      ["range", "$.root.element.roughness"],
    ]);
    const material = result.value.materials[0]!;
    assert.deepEqual([material.opacity, material.roughness, material.metallic], [0, 1, 0]);
  });

  test("a projected finish reports invalid emission and recovers on a valid edit", (): void => {
    using compiler = new AutoMovieCompiler();
    for (const r of [-1, 0.25, 0.5, -1]) {
      const input: IAutoMoviePartModel = {
        type: "part-model", id: "lamp",
        root: { part: { ...BLOCK, element: {
          ...BLOCK.element, emissive: { r, g: 0, b: 0, a: null, hex: null },
        } } },
      };
      assert.ok(compiler.parts.replace([input]).success);
      const result = compiler.parts.appearance(input.id);
      assert.deepEqual(result.success ? [] : result.errors.map((e) => e.path), r < 0 ? ["$.root.element.emissive"] : []);
      assert.equal(result.value?.materials[0]?.emissive?.r, r < 0 ? undefined : r);
    }
  });

  test("a projected finish checks the effective coat before separating swatches", (): void => {
    using compiler = new AutoMovieCompiler();
    const input: IAutoMoviePartModel = {
      type: "part-model", id: "coated",
      root: { part: {
        ...BLOCK,
        element: { ...BLOCK.element, opacity: -1, roughness: 0.25 },
        layers: [{ type: "coat", order: 1, opacity: 0.75, roughness: 2 }],
      } },
    };
    assert.ok(compiler.parts.replace([input]).success);
    const result = compiler.parts.appearance(input.id);
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map((e) => e.path), ["$.root.element.roughness"]);
    assert.equal(result.value?.materials[0]?.opacity, 0.75);
    assert.equal(result.value?.materials[0]?.roughness, 1);
  });

  test.each(["web", "cover"] as const)("recolours a grouped %s named __proto__ without losing its anchors or assembling again", (kind) => {
    const line = (name: string) => [
      { at: { use: "post", name } }, { at: { use: "post", name }, offset: [1, 0, 0] },
    ] as const;
    const post: IAutoMoviePartLeaf = kind === "web" ? BLOCK : {
      ...BLOCK,
      element: {
        ...BLOCK.element,
        shape: { type: "ellipsoid", radii: { x: 1, y: 1, z: 1 }, latitudes: 6, longitudes: 16 },
      },
    };
    const model = (color: `#${string}`): IAutoMoviePartModel => ({
      type: "part-model", id: "frame",
      root: { part: {
        type: "assembly", base: "post", joins: {}, uses: { post: { part: post } },
        groups: [{
          index: "i", count: { name: "sheets", value: 1, least: 1, reason: "One sheet spans the post." },
          each: kind === "web" ? {
            webs: { ["__proto__"]: { lines: [line("base")], color, roughness: 0.75 } },
            webLines: { ["__proto__"]: [line("top")] },
          } : {
            covers: { ["__proto__"]: { parts: ["post"], meridians: 4, color, roughness: 0.75 } },
          },
        }],
      } },
    });
    let assemblies = 0;
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) { if (type === "execute" && name === "partModel.compile") ++assemblies; },
    });
    for (const color of ["#aa9999", "#22cc33", "#aa9999"] as const) {
      assert.ok(compiler.parts.replace([model(color)]).success);
      const result = compiler.parts.appearance("frame");
      assert.ok(result.success, JSON.stringify(!result.success && result.errors));
      const web = result.value.parts.find((part) => part.id === "__proto__");
      assert.ok(web);
      const material = result.value.materials.find(({ id }) => id === web.material);
      assert.equal(material?.baseColor.hex, color);
      assert.equal(material?.roughness, 0.75);
      const specs = compiler.model.product({ target: "part-model", id: "frame" }, { type: "webs" });
      assert.ok(specs.success);
      assert.deepEqual(specs.value.map(({ partId, rows, cols, anchors, closed }) =>
        [partId, rows, cols, anchors.length, closed]), kind === "web"
        ? [["__proto__", 2, 2, 4, false]]
        : [["__proto__", 4, 7, 28, true]]);
      assert.equal(assemblies, 1);
    }
  });

  test("a projected finish preserves web range findings and corrected swatches", (): void => {
    using compiler = new AutoMovieCompiler();
    const input: IAutoMoviePartModel = {
      type: "part-model", id: "frame",
      root: { part: {
        type: "assembly", base: "post", joins: {}, ports: {},
        uses: { post: { part: {
          ...BLOCK,
          ports: {
            ...BLOCK.ports,
            right: { frame: { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
            corner: { frame: { xyz: [1, 0.2, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
          },
        } } },
        webs: { cloth: {
          lines: [
            [{ at: { use: "post", name: "base" } }, { at: { use: "post", name: "right" } }],
            [{ at: { use: "post", name: "top" } }, { at: { use: "post", name: "corner" } }],
          ],
          color: "#aa9999", roughness: -1, opacity: 2,
        } },
      } },
    };
    assert.ok(compiler.parts.replace([input]).success);
    const result = compiler.parts.appearance(input.id);
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map((e) => e.path), ["$.root.webs.cloth.opacity", "$.root.webs.cloth.roughness"]);
    const cloth = result.value?.parts.find((part) => part.id === "cloth");
    const material = result.value?.materials.find((m) => m.id === cloth?.material);
    assert.deepEqual([material?.opacity, material?.roughness], [1, 0]);
  });

  test("recolours without assembly (#8822)", (): void => {
    const makeMug = (
      color: `#${string}`,
      roughness: number,
      width: number = 0.08,
      coatColor?: `#${string}`,
      coverThickness?: number,
    ): IAutoMoviePartModel => ({
      type: "part-model",
      id: "mug-8822",
      root: {
        part: {
          type: "leaf",
          element: {
            shape: { type: "box", width, height: 0.1, depth: width },
            material: "ceramic",
            color,
            roughness,
            weight: { type: "measured", kg: 0.35 },
          },
          ports: {},
          ...(coatColor !== undefined || coverThickness !== undefined
            ? {
                layers: [
                  ...(coverThickness !== undefined
                    ? [{ type: "cover" as const, order: 0, thickness: coverThickness, substance: "rubber" }]
                    : []),
                  ...(coatColor !== undefined
                    ? [
                        {
                          type: "coat" as const,
                          order: 1,
                          color: coatColor,
                          image: { id: "band-art", chart: "cylinder" as const, scaleMeters: [0.05, 0.03] as const },
                        },
                      ]
                    : []),
                ],
              }
            : {}),
        },
      },
    });

    const execs: string[] = [];
    const count = (name: string): number => execs.filter((n) => n === name).length;
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") execs.push(name);
      },
    });
    const ref = { type: "reference" as const, target: "part-model" as const, id: "mug-8822" };

    // 1. Cold compile + appearance + scene + dimensions + properties.
    assert.ok(compiler.parts.replace([makeMug("#cc3322", 0.4, 0.08, "#ffaa00")]).success);
    const coldApp = compiler.parts.appearance("mug-8822");
    const coldScene = compiler.model.product(ref, { type: "scene" });
    const coldDims = compiler.model.product(ref, { type: "dimensions" });
    const coldProps = compiler.model.product(ref, { type: "properties" });
    assert.ok(coldApp.success && coldScene.success && coldDims.success && coldProps.success);
    assert.equal(coldApp.value.materials[0]?.baseColor.hex, "#ffaa00");
    assert.equal(count("partModel.compile"), 1);

    // 2. Swatch, roughness, and coat image/color edits run ZERO assemblies, solid builds, or mass passes.
    for (const [nextColor, nextRough, nextCoat] of [
      ["#2255cc", 0.4, "#ffaa00"],
      ["#2255cc", 0.85, "#ffaa00"],
      ["#2255cc", 0.85, "#11aa44"],
    ] as const) {
      execs.length = 0;
      assert.ok(compiler.parts.replace([makeMug(nextColor, nextRough, 0.08, nextCoat)]).success);
      const app = compiler.parts.appearance("mug-8822");
      const scene = compiler.model.product(ref, { type: "scene" });
      const dims = compiler.model.product(ref, { type: "dimensions" });
      const props = compiler.model.product(ref, { type: "properties" });
      assert.ok(app.success && scene.success && dims.success && props.success);
      assert.equal(count("partModel.compile"), 0);
      assert.equal(count("partModel.forms"), 0);
      assert.equal(count("partModel.bodyMass"), 0);
      assert.equal(count("partModel.mass"), 0);
      assert.equal(app.value.materials[0]?.baseColor.hex, nextCoat);
      assert.equal(app.value.materials[0]?.roughness, nextRough);
      assert.deepEqual(scene.value, app.value);
    }

    // 3. Positive controls: physical width or physical cover thickness edit DOES re-assemble.
    execs.length = 0;
    assert.ok(compiler.parts.replace([makeMug("#2255cc", 0.85, 0.1, "#11aa44")]).success);
    assert.ok(compiler.parts.appearance("mug-8822").success);
    assert.equal(count("partModel.compile"), 1);

    execs.length = 0;
    assert.ok(compiler.parts.replace([makeMug("#2255cc", 0.85, 0.1, "#11aa44", 0.002)]).success);
    assert.ok(compiler.parts.appearance("mug-8822").success);
    assert.equal(count("partModel.compile"), 1);
  });

  test("propagates drawingGroups, signpost face zones/coats, mug band, and mirrored leaves without reassembly (#8822)", (): void => {
    const makeSignpost = (opts: {
      readonly zoneColor: `#${string}`;
      readonly faceColor: `#${string}`;
      readonly imageId: string;
      readonly scaleMeters: readonly [number, number];
    }): IAutoMoviePartModel => ({
      type: "part-model",
      id: "signpost-8822",
      root: {
        part: {
          type: "leaf",
          element: {
            shape: {
              type: "extrusion",
              depth: 0.02,
              outer: [
                { x: -0.2, y: -0.1 },
                { x: 0.2, y: -0.1 },
                { x: 0.2, y: 0.1 },
                { x: -0.2, y: 0.1 },
              ],
              keyedOuter: {
                start: { x: -0.2, y: -0.1 },
                closed: true,
                segments: [
                  { type: "line", key: "south", to: { x: 0.2, y: -0.1 } },
                  { type: "line", key: "east", to: { x: 0.2, y: 0.1 } },
                  { type: "line", key: "north", to: { x: -0.2, y: 0.1 } },
                  { type: "line", key: "west", to: { x: -0.2, y: -0.1 } },
                ],
              },
              paintZones: [{ id: "edge-stripe", segment: "east", color: opts.zoneColor }],
            },
            material: "aluminum",
            color: "#d8dce0",
            roughness: 0.4,
            weight: { type: "measured", kg: 0.6 },
          },
          ports: {},
          layers: [
            {
              type: "coat",
              order: 0,
              faces: ["front"],
              color: opts.faceColor,
              image: {
                id: opts.imageId,
                chart: "planar",
                scaleMeters: opts.scaleMeters,
                offsetMeters: [0.02, 0.01],
              },
            },
          ],
        },
      },
    });

    const makeBandedMug = (opts: {
      readonly imageId: string;
      readonly scaleMeters: readonly [number, number];
      readonly band: readonly [number, number];
    }): IAutoMoviePartModel => ({
      type: "part-model",
      id: "banded-mug-8822",
      root: {
        part: {
          type: "leaf",
          element: {
            shape: { type: "cylinder", radius: 0.04, height: 0.1 },
            material: "ceramic",
            color: "#f2efe9",
            roughness: 0.35,
            weight: { type: "measured", kg: 0.32 },
          },
          ports: {},
          layers: [
            {
              type: "coat",
              order: 0,
              faces: ["side"],
              color: "#ffffff",
              image: {
                id: opts.imageId,
                chart: "cylinder",
                scaleMeters: opts.scaleMeters,
                offsetMeters: [0, opts.band[0]],
                band: opts.band,
              },
            },
          ],
        },
      },
    });

    const makeMirroredSign = (ink: `#${string}`): IAutoMoviePartModel => {
      const panel: IAutoMoviePartAssembly = {
        type: "assembly",
        base: "board",
        uses: {
          board: {
            part: {
              type: "leaf",
              element: {
                shape: { type: "box", width: 0.3, height: 0.5, depth: 0.02 },
                material: "plastic",
                color: "#e6b800",
                roughness: 0.4,
                weight: { type: "measured", kg: 0.4 },
              },
              ports: {
                face: { frame: { xyz: [0, 0, 0.012], xyzw: [0, 0, 0, 1] }, accepts: "both" },
                back: { frame: { xyz: [0, 0, -0.05], xyzw: [0, 0, 0, 1] }, accepts: "both" },
              },
            },
          },
          warning: {
            part: {
              type: "leaf",
              element: {
                shape: { type: "box", width: 0.18, height: 0.18, depth: 0.002 },
                color: ink,
                roughness: 0.5,
                decal: true,
                weight: { type: "drawing" },
              },
              ports: {
                back: { frame: { xyz: [0, 0, -0.001], xyzw: [0, 0, 0, 1] }, accepts: "both" },
              },
            },
          },
        },
        joins: {
          mark: { type: "fixed", from: { use: "board", name: "face" }, to: { use: "warning", name: "back" } },
        },
        ports: {
          center: { use: "board", name: "back" },
        },
      };
      return {
        type: "part-model",
        id: "mirrored-sign-8822",
        root: {
          part: {
            type: "assembly",
            base: "frontPanel",
            uses: {
              frontPanel: { part: panel },
              backPanel: { part: panel, mirror: "z" },
            },
            joins: {
              hinge: {
                type: "fixed",
                from: { use: "frontPanel", name: "center" },
                to: { use: "backPanel", name: "center" },
              },
            },
          },
        },
      };
    };

    const execs: string[] = [];
    const count = (name: string): number => execs.filter((n) => n === name).length;
    using compiler = new AutoMovieCompiler({
      observe({ type, name }) {
        if (type === "execute") execs.push(name);
      },
    });

    // 1. Signpost face: drawingGroups carry both keyed paintZone and planar face coat image.
    assert.ok(
      compiler.parts.replace([
        makeSignpost({ zoneColor: "#cc2222", faceColor: "#114499", imageId: "sign-arrow", scaleMeters: [0.2, 0.1] }),
        makeBandedMug({ imageId: "mug-logo", scaleMeters: [0.25, 0.04], band: [0.02, 0.06] }),
        makeMirroredSign("#13579b"),
      ]).success,
    );
    const signRef = { type: "reference" as const, target: "part-model" as const, id: "signpost-8822" };
    const signScene = compiler.model.product(signRef, { type: "scene" });
    assert.ok(signScene.success);
    assert.ok(signScene.value.drawingGroups && signScene.value.drawingGroups.length >= 2);
    const stripeGrp = signScene.value.drawingGroups.find((g) => g.zoneId === "edge-stripe");
    const frontGrp = signScene.value.drawingGroups.find((g) => g.face === "front");
    assert.ok(stripeGrp !== undefined && frontGrp !== undefined);
    const stripeMat = signScene.value.materials.find((m) => m.id === stripeGrp.material);
    const frontMat = signScene.value.materials.find((m) => m.id === frontGrp.material);
    assert.equal(stripeMat?.baseColor.hex, "#cc2222");
    assert.equal(frontMat?.baseColor.hex, "#114499");
    const frontTex = frontMat?.baseColorTexture;
    assert.ok(frontTex !== null && typeof frontTex === "object");
    assert.equal(frontTex.asset, "sign-arrow");
    assert.equal(frontTex.coordinateSource, "surface-metres");
    assert.ok(nclose(frontTex.transform!.scale!.x, 5, 1e-9));
    assert.ok(nclose(frontTex.transform!.offset!.x, -0.1, 1e-9));

    // Edit signpost zone color, face coat color, image id and metric scale -> ZERO reassembly.
    execs.length = 0;
    assert.ok(
      compiler.parts.update(
        makeSignpost({ zoneColor: "#22aa44", faceColor: "#ee5500", imageId: "sign-stop", scaleMeters: [0.4, 0.2] }),
      ).success,
    );
    const signEdited = compiler.model.product(signRef, { type: "scene" });
    assert.ok(signEdited.success);
    assert.equal(count("partModel.compile"), 0);
    assert.equal(count("partModel.forms"), 0);
    assert.equal(count("partModel.bodyMass"), 0);
    assert.equal(count("partModel.mass"), 0);
    const editedStripeGrp = signEdited.value.drawingGroups!.find((g) => g.zoneId === "edge-stripe")!;
    const editedFrontGrp = signEdited.value.drawingGroups!.find((g) => g.face === "front")!;
    assert.equal(signEdited.value.materials.find((m) => m.id === editedStripeGrp.material)?.baseColor.hex, "#22aa44");
    const editedFrontMat = signEdited.value.materials.find((m) => m.id === editedFrontGrp.material)!;
    assert.equal(editedFrontMat.baseColor.hex, "#ee5500");
    const editedFrontTex = editedFrontMat.baseColorTexture;
    assert.ok(editedFrontTex !== null && typeof editedFrontTex === "object");
    assert.equal(editedFrontTex.asset, "sign-stop");
    assert.ok(nclose(editedFrontTex.transform!.scale!.x, 2.5, 1e-9));

    // 2. Banded mug: drawingGroups automatically carry band + metric texture transform, updated with 0 reassembly.
    const mugRef = { type: "reference" as const, target: "part-model" as const, id: "banded-mug-8822" };
    const mugCold = compiler.model.product(mugRef, { type: "scene" });
    assert.ok(mugCold.success);
    assert.deepEqual(mugCold.value.drawingGroups?.[0]?.band, [0.02, 0.06]);
    execs.length = 0;
    assert.ok(
      compiler.parts.update(
        makeBandedMug({ imageId: "mug-crest", scaleMeters: [0.25, 0.05], band: [0.03, 0.08] }),
      ).success,
    );
    const mugEdited = compiler.model.product(mugRef, { type: "scene" });
    assert.ok(mugEdited.success);
    assert.equal(count("partModel.compile"), 0);
    assert.deepEqual(mugEdited.value.drawingGroups?.[0]?.band, [0.03, 0.08]);
    const mugEditedTex = mugEdited.value.materials.find(
      (m) => m.id === mugEdited.value.drawingGroups![0]!.material,
    )?.baseColorTexture;
    assert.ok(mugEditedTex !== null && typeof mugEditedTex === "object");
    assert.equal(mugEditedTex.asset, "mug-crest");

    // 3. Mirrored assembly: BOTH sides receive authored ink (zero #808080 leak) and recolour with 0 reassembly.
    const mirroredCold = compiler.parts.appearance("mirrored-sign-8822");
    assert.ok(mirroredCold.success);
    const inkIdsCold = new Set(
      mirroredCold.value.materials.filter((m) => m.baseColor.hex === "#13579b").map((m) => m.id),
    );
    assert.equal(
      mirroredCold.value.parts.filter((p) => p.material !== null && inkIdsCold.has(p.material)).length,
      2,
    );
    assert.equal(
      mirroredCold.value.materials.some((m) => m.baseColor.hex === "#808080"),
      false,
    );
    execs.length = 0;
    assert.ok(compiler.parts.update(makeMirroredSign("#c44332")).success);
    const mirroredEdited = compiler.parts.appearance("mirrored-sign-8822");
    assert.ok(mirroredEdited.success);
    assert.equal(count("partModel.compile"), 0);
    const inkIdsEdited = new Set(
      mirroredEdited.value.materials.filter((m) => m.baseColor.hex === "#c44332").map((m) => m.id),
    );
    assert.equal(
      mirroredEdited.value.parts.filter((p) => p.material !== null && inkIdsEdited.has(p.material)).length,
      2,
    );
  });
});

test("outer coats override repeated referenced leaves without touching physical queries", () => {
  const runs: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) { if (type === "execute") runs.push(name); },
  });
  const tile: IAutoMoviePartModel = {
    type: "part-model", id: "tile", root: {
      part: {
        type: "assembly", base: "face", joins: {},
        uses: { face: { part: BLOCK, coats: { ".": { opacity: 0.75, roughness: 0.25 } } } },
      },
    },
  };
  const rack: IAutoMoviePartModel = {
    type: "part-model", id: "rack", root: { part: {
      type: "assembly", base: "base", joins: {},
      uses: {
        base: { part: BLOCK },
        tile: {
          part: { type: "reference", target: "part-model", id: tile.id },
          copies: [
            { key: "left", frame: { xyz: [-1, 0, 0], xyzw: [0, 0, 0, 1] } },
            { key: "right", frame: { xyz: [1, 0, 0], xyzw: [0, 0, 0, 1] } },
          ],
        },
      },
    } },
  };
  assert.ok(compiler.parts.replace([rack, tile]).success);
  const ref = { target: "part-model", id: rack.id } as const;
  const initial = compiler.model.compile(ref);
  const before = compiler.parts.appearance(rack.id);
  const solids = compiler.model.product(ref, { type: "solids" });
  assert.ok(initial.success && before.success && solids.success);
  runs.length = 0;
  assert.ok(compiler.parts.update({
    ...rack, root: { ...rack.root, coats: {
      unknownZ: "#ff0000",
      "tile[left]/face": { color: "#112233", metallic: 0.5 },
      "tile/face": { color: "#445566", roughness: 0.125 },
      unknownA: "#ff00ff",
    } },
  }).success);
  const painted = compiler.parts.appearance(rack.id);
  const published = compiler.model.compile(ref);
  assert.ok(!painted.success && painted.value && !published.success && published.value);
  assert.deepEqual(published.errors.map((finding) => finding.segments.slice(-2)), [
    ["coats", "unknownZ"], ["coats", "unknownA"],
  ]);
  assert.deepEqual(published.value.model.materials, painted.value.materials);
  const left = painted.value.materials.find((entry) => entry.baseColor.hex === "#112233");
  const right = painted.value.materials.find((entry) => entry.baseColor.hex === "#445566");
  assert.ok(left && right);
  assert.equal(left.metallic, 0.5);
  assert.equal(right.metallic, 0);
  for (const finish of [left, right]) {
    assert.equal(finish.opacity, 0.75);
    assert.equal(finish.roughness, 0.125);
  }
  assert.deepEqual(painted.value.body, before.value.body);
  assert.deepEqual(compiler.model.product(ref, { type: "solids" }), solids);
  assert.ok(runs.includes("partModel.look"));
  for (const name of ["compile", "forms", "surface", "drawing", "mass", "bodyMass", "finishMass"])
    assert.equal(runs.filter((run) => run === "partModel." + name).length, 0, name);

  // The same canonical declaration can place its errors in another order.
  const pin = compiler.pin();
  runs.length = 0;
  try {
    assert.ok(compiler.parts.update({
      ...rack, root: { ...rack.root, coats: {
        unknownA: "#ff00ff",
        "tile/face": { color: "#445566", roughness: 0.125 },
        "tile[left]/face": { color: "#112233", metallic: 0.5 },
        unknownZ: "#ff0000",
      } },
    }).success);
    const changed = compiler.model.compile(ref);
    const saved = pin.model.compile(ref);
    assert.ok(!changed.success && !saved.success);
    assert.deepEqual(changed.errors.map((item) => item.segments.at(-1)), ["unknownA", "unknownZ"]);
    assert.deepEqual(saved.errors, published.errors);
    assert.equal(changed.value?.key, published.value.key);
    assert.ok(!runs.includes("partModel.look") && !runs.includes("partModel.compile"));
  } finally {
    pin.release();
  }
});

test("an active mount tracks its carrier while deferred laws run only on demand", () => {
  const runs: string[] = [];
  using compiler = new AutoMovieCompiler({
    observe({ type, name }) { if (type === "execute") runs.push(name); },
  });
  const support = (height: number): IAutoMoviePartModel => ({
    type: "part-model", id: "support", root: { part: {
      ...BLOCK, sites: {
        contact: { frame: { xyz: [0, height, 0], xyzw: [0, 0, 0, 1] }, surface: { type: "point" } },
      },
    } },
  });
  const mounted: IAutoMoviePartModel = {
    type: "part-model", id: "mounted", root: {
      part: BLOCK,
      acoustic: "wood",
      attach: {
        wearer: { type: "reference", target: "part-model", id: "support" },
        target: "site", id: "contact",
        frame: { xyz: [0, 0.125, 0], xyzw: [0, 0, 0, 1] },
      },
    },
  };
  assert.ok(compiler.parts.replace([support(0.0625), mounted]).success);
  const ref = { target: "part-model", id: mounted.id } as const;
  const request = { ports: ["base"], controls: [] };
  const first = compiler.parts.prepare(ref.id, request);
  assert.ok(first.success);
  assert.deepEqual(first.value.pose({}).value?.ports.base?.xyz, [0, 0.1875, 0]);
  assert.ok(!runs.includes("partModel.mass") && !runs.includes("partModel.surface"));
  const publication = compiler.model.compile(ref);
  assert.ok(publication.success);
  assert.ok(!runs.includes("partModel.law"));
  for (let i = 0; i < 2; ++i)
    assert.equal(compiler.model.product(ref, { type: "acoustic" }).value, "wood");
  assert.equal(runs.filter((name) => name === "partModel.law").length, 1);
  assert.equal(compiler.model.product(publication.value, { type: "acoustic" }).value, "wood");
  assert.ok(compiler.parts.update(support(0.03125)).success);
  const second = compiler.model.prepare(ref, { tables: [], sites: [], parts: request });
  assert.ok(second.success);
  assert.deepEqual(second.value.pose({}).value?.ports.base?.xyz, [0, 0.15625, 0]);
  assert.deepEqual(first.value.pose({}).value?.ports.base?.xyz, [0, 0.1875, 0]);
  first.value.close();
  second.value.close();
});
