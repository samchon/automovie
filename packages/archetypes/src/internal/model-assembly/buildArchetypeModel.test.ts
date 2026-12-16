import assert from "node:assert/strict";
import { AutoMovieCorePopulationRuntime } from "@automovie/core";
import type { IAutoMovieCompiledInstanceSet, IAutoMovieModel } from "@automovie/interface";
import { AutoMovieRenderInstanceSet } from "@automovie/render";
import * as THREE from "three";
import { test } from "vitest";
import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeCar as Car } from "../../vehicles/land/AutoMovieArchetypeCar";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import type { IArchetypeBuilderParts } from "./IArchetypeBuilderParts";
import { addArchetypeBuilderPart } from "./addArchetypeBuilderPart";
import { buildArchetypeModel } from "./buildArchetypeModel";
import { createArchetypeBuilderParts } from "./createArchetypeBuilderParts";

test("direct and planned sedans share rigid buffers only in the same pose", (): void => {
  const instanceSet: IAutoMovieCompiledInstanceSet =
    AutoMovieCorePopulationRuntime.materializeCompiledInstanceSet({
      instanceSet: {
        id: "traffic", model: "first", count: 8, seed: 7, facingDeg: 0,
        layout: { kind: "grid", rows: 1, columns: 8, spacing: { x: 4, z: 4 } },
        anchor: { x: 0, y: 0, z: -12 },
        variation: { scale: { min: 1, max: 1 }, palette: ["#ff0000", "#00ff00"], traits: [] },
        prototypes: [{ id: "sibling", model: "second", weight: 1 }],
      },
      world: { routes: [] },
    });
  const params: Car.ISedanParams = { kind: "sedan", model: "corolla" };
  const direct: Car.IOutputs["model"] = requireArchetypeFixture(Car.create(params, 42));
  const planned: Car.IOutputs["model"] = requireArchetypeFixture(
    Car.prepare().edit(params, 42).read({ type: "model" }),
  );
  for (const steered of [false, true]) {
    const second: typeof planned = steered ? requireArchetypeFixture(planned.articulate({ wheel: 30 })) : planned;
    const models: Map<string, IAutoMovieModel> = new Map([
      [instanceSet.prototypes[0]!.lod[0]!.runtimeModel, direct],
      [instanceSet.prototypes[1]!.lod[0]!.runtimeModel, second],
    ]);
    const set: ReturnType<typeof AutoMovieRenderInstanceSet.buildInstancedInstanceSet> =
      AutoMovieRenderInstanceSet.buildInstancedInstanceSet({ instanceSet, models });
    const retired: Map<THREE.Material, number> = new Map();
    try {
      const batches: THREE.InstancedMesh[] = set.object.children as THREE.InstancedMesh[];
      assert.equal(batches.length, 2);
      const [a, b] = batches;
      const position = a!.geometry.getAttribute("position");
      const other = b!.geometry.getAttribute("position");
      if (steered) {
        assert.notEqual(position, other);
        assert.notDeepEqual(position.array, other.array);
      } else {
        for (const [name, attr] of Object.entries(a!.geometry.attributes))
          assert.equal(attr, b!.geometry.getAttribute(name));
        assert.equal(a!.geometry.index, b!.geometry.index);
        assert.deepEqual(a!.geometry.groups, b!.geometry.groups);
        assert.notEqual(a!.geometry.boundingBox, b!.geometry.boundingBox);
      }
      assert.notEqual(a!.instanceMatrix, b!.instanceMatrix);
      assert.notEqual(a!.instanceColor, b!.instanceColor);
      const first: THREE.Material[] = a!.material as THREE.Material[];
      const sibling: THREE.Material[] = b!.material as THREE.Material[];
      assert.notEqual(first[0], sibling[0]);
      first[0]!.visible = false;
      assert.ok(sibling[0]!.visible);
      for (const material of new Set([...first, ...sibling])) {
        retired.set(material, 0);
        material.addEventListener("dispose", () => { retired.set(material, retired.get(material)! + 1); });
      }
    } finally {
      set.dispose();
      set.dispose();
    }
    assert.ok(retired.size > 0 && [...retired.values()].every((count) => count === 1));
  }
});

/** A crate of two boxes, the lid twice as dense as the body. */
function crate(): IArchetypeBuilderParts {
  const inventory: IArchetypeBuilderParts = createArchetypeBuilderParts("crate");
  addArchetypeBuilderPart(inventory, "body", { type: "primitive", shape: { type: "box", width: 1, height: 1, depth: 1 } }, { x: 0, y: 0.5, z: 0 }, undefined, undefined);
  addArchetypeBuilderPart(inventory, "lid", { type: "primitive", shape: { type: "box", width: 1, height: 0.1, depth: 1 } }, { x: 0, y: 1.05, z: 0 }, undefined, { density: 2 });
  return inventory;
}

function draw(): AutoMovieArchetypeDrawSession<"width"> {
  const session: AutoMovieArchetypeDrawSession<"width"> = new AutoMovieArchetypeDrawSession("crate", { width: "m" }, undefined);
  session.derive("width", 1);
  return session;
}

const SIZE: IAutoMovieVector3 = { x: 1, y: 1, z: 1 };
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const TOP: IAutoMovieAffordance<"top"> = {
  id: "top",
  kind: "surface",
  extent: null,
  frame: {
    translation: { x: 0, y: 0.5, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: SIZE,
  },
};

function builder(): AutoMovieArchetypeBuilder<"top", "width"> {
  return new AutoMovieArchetypeBuilder({ name: "crate", material: "wood", draw: draw() });
}

test("extending a builder leaves the earlier model and its future poses intact", (): void => {
  const assembly = builder().box("body", SIZE, ORIGIN);
  const first = assembly.build(4);
  const second = assembly
    .box("lid", SIZE, { x: 0, y: 1, z: 0 }, { surface: "rubber" })
    .affordance(TOP)
    .build(8);
  const retry = requireArchetypeFixture(first.articulate({}));
  assert.deepEqual(retry.parts.map((part) => part.id), ["body"]);
  assert.equal(retry.affordances.length, 0);
  assert.equal(first.surface("lid"), null);
  assert.deepEqual(second.parts.map((part) => part.id), ["body", "lid"]);
  assert.equal(second.surface("lid"), "rubber");
  assert.equal(second.affordances.length, 1);
});

test("a part and its contact can share a name, two contacts cannot", (): void => {
  const assembly = builder().box("top", SIZE, ORIGIN).affordance(TOP);
  const first = assembly.build(4);
  assembly.affordance({ ...TOP });
  assert.throws(() => assembly.build(4), /affordance.*top/);
  assert.equal(first.affordances.length, 1);
  assert.equal(requireArchetypeFixture(first.articulate({})).affordances.length, 1);
});

test("a published pose owns its placements and flat material colours", (): void => {
  const base = builder().box("body", SIZE, ORIGIN).build(4);
  const other = requireArchetypeFixture(base.articulate({}));
  const initial = { ...other.materials[0]!.baseColor };
  base.parts[0]!.transform!.translation.x = 2;
  base.materials[0]!.baseColor.r = 1;
  for (const pose of [other, requireArchetypeFixture(base.articulate({}))]) {
    assert.equal(pose.parts[0]!.transform!.translation.x, 0);
    assert.deepEqual(pose.materials[0]!.baseColor, initial);
  }
});

test("absent prototype-named surfaces stay undeclared", (): void => {
  const model = builder().box("body", SIZE, ORIGIN).build(4);
  for (const id of ["toString", "constructor", "__proto__"])
    assert.equal(model.surface(id), null);
});

test("prototype-named parts use their own shares, densities and surfaces", (): void => {
  const model = builder()
    .box("toString", SIZE, ORIGIN)
    .box("constructor", SIZE, { x: 1, y: 0, z: 0 }, { density: 2 })
    .box("__proto__", SIZE, { x: 2, y: 0, z: 0 }, { share: 3, surface: "rubber" })
    .build(6);
  assert.deepEqual(Object.keys(model.masses), ["toString", "constructor", "__proto__"]);
  assert.deepEqual(Object.values(model.masses), [1, 2, 3]);
  assert.equal(model.surface("__proto__"), "rubber");
  assert.equal(model.surface("constructor"), null);
});

test("shares the stated mass among the parts by volume and density", (): void => {
  const model = buildArchetypeModel({ name: "crate", material: "wood", draw: draw() }, crate(), [], [], [], undefined, 12);
  // The body is 1 m³ at density 1 and the lid 0.1 m³ at density 2: 10 kg and 2 kg.
  assert.ok(Math.abs((model.masses.body ?? NaN) - 10) <= 1e-9);
  assert.ok(Math.abs((model.masses.lid ?? NaN) - 2) <= 1e-9);
  assert.equal(model.body?.mass, 12);
});

test("names the model after its producer unless given an id, and records the drawn dimensions", (): void => {
  const named = buildArchetypeModel({ name: "crate", material: "wood", draw: draw() }, crate(), [], [], [], undefined, 12);
  assert.equal(named.id, "crate");
  assert.deepEqual(named.dimensions, { width: 1 });
  assert.equal(buildArchetypeModel({ id: "set/crate", name: "crate", material: "wood", draw: draw() }, crate(), [], [], [], undefined, 12).id, "set/crate");
});

test("sounds as its material unless the producer declares the class", (): void => {
  assert.equal(buildArchetypeModel({ name: "crate", material: "rubber", draw: draw() }, crate(), [], [], [], undefined, 12).acoustic, "soft");
  assert.equal(buildArchetypeModel({ name: "crate", material: "rubber", acoustic: "wood", draw: draw() }, crate(), [], [], [], undefined, 12).acoustic, "wood");
});

test("states friction only for a declared resting surface", (): void => {
  const bare = buildArchetypeModel({ name: "crate", material: "wood", draw: draw() }, crate(), [], [], [], undefined, 12);
  assert.equal(bare.body?.friction, undefined);
  assert.equal(bare.body?.kineticFriction, undefined);
  const resting = buildArchetypeModel({ name: "crate", material: "wood", draw: draw() }, crate(), [], [], [], undefined, 12, { rests: "rubber" });
  const friction: number | undefined = resting.body?.friction;
  assert.ok(friction !== undefined && friction > 0, `${friction}`);
  // An undeclared ground is concrete.
  const onConcrete = buildArchetypeModel({ name: "crate", material: "wood", draw: draw() }, crate(), [], [], [], undefined, 12, { rests: "rubber", ground: "concrete" });
  assert.equal(onConcrete.body?.friction, friction);
  assert.equal(onConcrete.body?.kineticFriction, resting.body?.kineticFriction);
});
