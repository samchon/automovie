import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import type { IArchetypeBuilderParts } from "./IArchetypeBuilderParts";
import { addArchetypeBuilderPart } from "./addArchetypeBuilderPart";
import { buildArchetypeModel } from "./buildArchetypeModel";
import { createArchetypeBuilderParts } from "./createArchetypeBuilderParts";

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
