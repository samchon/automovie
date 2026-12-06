import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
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
