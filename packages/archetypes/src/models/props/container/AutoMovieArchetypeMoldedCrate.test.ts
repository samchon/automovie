import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeMoldedCrate } from "./AutoMovieArchetypeMoldedCrate";

const crate = AutoMovieArchetypeMoldedCrate.create({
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
    const plain = AutoMovieArchetypeMoldedCrate.create(params, 5);
    const high = AutoMovieArchetypeMoldedCrate.create({ ...params, detail: "high" }, 5);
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

test("the crate's centre post clears a hand by the thickness of its actual wall", () => {
  const sizes = { sizes: "specimen", width: 0.2, height: 0.3, depth: 0.27, mass: 2.3 } as const;
  const held = { ...sizes, handHolds: true } as const;
  const { model, site, affordance } = prepareArchetype(AutoMovieArchetypeMoldedCrate.create(held));
  // A 12 mm end wall and half a 12 mm middle post leave 117 mm for a 115 mm reach.
  assertNear(model.dimensions.handSpace!, 0.002, "room left");
  assertNear(model.dimensions.ribHeight!, 0.179, "rib below the sill");
  const { x, y, z } = site("frontLeftGrip");
  assertTriple([x, y, z], [0.094, 0.276, 0.058], "under the rail");
  assertNear(affordance("frontLeftGrip").aperture!, 0.012, "wall");
  assertNear(affordance("frontLeftGrip").length!, 0.1, "hand breadth");
  assertArchetypeFault(AutoMovieArchetypeMoldedCrate.create({ ...held, depth: 0.26 }), "Two hands fit");
  // With the same depth, a 14 mm wall consumes the remaining clearance.
  assertArchetypeFault(AutoMovieArchetypeMoldedCrate.create({ ...held, build: { wall: 0.07 } }), "Two hands fit");
  const thin = prepareArchetype(AutoMovieArchetypeMoldedCrate.create({ ...held, depth: 0.26, build: { wall: 0.04 } }));
  assertNear(thin.model.dimensions.handSpace!, 0.003, "clearance with an 8 mm wall");
  assertNear(thin.affordance("frontLeftGrip").aperture!, 0.008, "thinner rim");
  const hold = { height: 0.04, sill: 0.015, fromEnd: 0.05 };
  const custom = prepareArchetype(AutoMovieArchetypeMoldedCrate.create({ ...held, build: { hold } }));
  assertNear(custom.affordance("rearRightGrip").length!, 0.1, "ends at the corner");
  assertNear(custom.model.dimensions.handSpace!, 0.017, "shorter reach");
  const bare = prepareArchetype(AutoMovieArchetypeMoldedCrate.create({ ...sizes, depth: 0.26 }));
  assert.equal(bare.model.dimensions.handSpace, undefined);
  assert.deepEqual(bare.model.affordances.map(({ id }) => id), ["inside"]);
});
