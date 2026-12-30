import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeMoldedCrate as Crate } from "./AutoMovieArchetypeMoldedCrate";

const crate = Crate.create({
  sizes: "specimen", width: 0.6, height: 0.4, depth: 0.5, mass: 3,
  handHolds: true, colors: { crate: "#35804b" },
  build: {
    floor: 0.1, rail: 0.075, wall: 0.04, ribs: 6, sideRibs: 3,
    hold: { height: 0.08, sill: 0.025, fromEnd: 0.09, breadth: 0.12 },
  },
}, 7);

test("ends the short ribs below the crate's hand openings", () => {
  const { model, reader, affordance } = prepareArchetype(crate);
  const pieces = (prefix: string) => model.parts
    .filter(({ id }) => id.startsWith(prefix)).map(({ id }) => id);
  assert.equal(pieces("rib-x-").length, 12);
  assert.equal(pieces("rib-z-").length, 6);
  assert.ok(model.materials.some(({ baseColor }) => baseColor.hex === "#35804b"));
  assertNear(archetypeExtent(reader, "y", pieces("rib-x-")).size, 0.33, "end ribs");
  assertNear(archetypeExtent(reader, "y", pieces("rib-z-")).size, 0.225, "side ribs");
  assertNear(archetypeExtent(reader, "y", pieces("sill-z-")).size, 0.025, "sill");
  assertNear(archetypeExtent(reader, "y", pieces("post-z-")).size, 0.08, "opening");
  assertNear(archetypeExtent(reader, "y", pieces("rim-z-")).size, 0.03, "rail");
  assertNear(affordance("frontLeftGrip").aperture!, 0.02, "wall thickness");
  assertNear(affordance("frontLeftGrip").length!, 0.12, "hand width");
});

test("turns all four grips with the crate's floor", () => {
  const { site, affordance } = prepareArchetype({
    ...crate,
    connections: crate.connections!.map((connection) => connection.parent.part === null
      ? { ...connection, parent: { ...connection.parent, turn: { y: 90 } } }
      : connection),
  });
  for (const [name, left, front] of [
    ["frontLeftGrip", 1, 1], ["frontRightGrip", -1, 1],
    ["rearLeftGrip", 1, -1], ["rearRightGrip", -1, -1],
  ] as const) {
    const { x, y, z } = site(name);
    assertTriple([x, y, z], [front * 0.14, 0.38, -left * 0.29], name);
    const { rotation } = affordance(name).frame;
    const out = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 0, y: 1, z: 0 });
    const along = AutoMovieGeometryQuaternion.rotateVector(rotation, { x: 1, y: 0, z: 0 });
    assertTriple([out.x, out.y, out.z], [0, -1, 0], name + " palm");
    assertTriple([along.x, along.y, along.z], [1, 0, 0], name + " rail");
  }
});

test("omitting the crate openings restores full ribs and removes the lift sites", () => {
  const size = { sizes: "specimen", width: 0.5, height: 0.3, depth: 0.4, mass: 2.3 } as const;
  for (const handHolds of [false, true]) {
    const params = handHolds ? { ...size, handHolds: true as const } : size;
    const plain = Crate.create(params, 5);
    const high = Crate.create({ ...params, detail: "high" }, 5);
    const pair = assertArchetypeDetail(plain, high);
    assert.ok(pair.drawn.has("floor"));
    const { model, reader, site } = prepareArchetype(plain);
    const sides = model.parts.filter(({ id }) => id.startsWith("rib-z-"));
    assert.equal(sides.length, 8);
    const ribs = archetypeExtent(reader, "y", sides.map(({ id }) => id));
    assertNear(ribs.low, 0.036, "floor");
    assertNear(ribs.size, handHolds ? 0.179 : 0.234, "side rib height");
    assertNear(site("inside").y, 0.036, "inside");
    assert.equal(model.parts.filter(({ id }) => /^(post|sill)-z-/.test(id)).length, handHolds ? 4 : 0);
    if (!handHolds) assert.deepEqual(model.affordances.map(({ id }) => id), ["inside"]);
  }
});
