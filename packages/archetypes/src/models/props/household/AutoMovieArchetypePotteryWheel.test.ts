import { AutoMovieGeometryTransform } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { prepareStationery } from "../../../internal/test/archetypes/prepareStationery";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { stationerySite } from "../../../internal/test/archetypes/stationerySite";
import { AutoMovieArchetypePotteryWheel } from "./AutoMovieArchetypePotteryWheel";

test("a pottery wheel turns its clay on the head and lets two hands raise and thin the wall", (): void => {
  const near = (actual: number, expected: number, what: string): void =>
    assert.ok(Math.abs(actual - expected) <= 1e-12, `${what}: ${actual} vs ${expected}`);
  const { reader, model } = prepareStationery(
    AutoMovieArchetypePotteryWheel.create({ id: "wheel", fixed: { mark: 0.07 } }),
    true,
  );
  assert.equal(model.id, "wheel");
  near(archetypeExtent(reader, "y", ["stand"]).low, 0, "the stand on the floor");
  near(archetypeExtent(reader, "x", ["head"]).size, 0.3, "the head across");
  near(archetypeExtent(reader, "y", ["head"]).high, 0.45, "the head's height");
  near(archetypeExtent(reader, "y", ["lump"]).low, 0.45, "the lump on the head");
  const head = stationerySite(model, "head");
  near(head.frame.translation.y, 0.45, "the place on the head");
  assert.deepEqual(head.parts, ["head"]);
  const mark = stationerySite(model, "mark");
  assert.equal(mark.rides, "head");
  near(mark.frame.translation.y, 0.45, "the mark on the head");
  near(mark.frame.translation.z, 0.07, "the mark at its author's distance");

  const wall = archetypeExtent(reader, "y", ["wall"]);
  const outside = stationerySite(model, "outside").frame;
  const inside = stationerySite(model, "inside").frame;
  near(outside.translation.z, archetypeExtent(reader, "z", ["wall"]).high, "the outer hand on the wall");
  near(outside.translation.y, wall.high, "the hands at the rim");
  near(outside.translation.z - inside.translation.z, 0.008, "the wall between the hands");
  near(AutoMovieGeometryTransform.axis(outside, "y").z, 1, "the outer hand's side");
  near(AutoMovieGeometryTransform.axis(inside, "y").z, -1, "the inner hand's side");

  const state = { raise: [0.1] };
  const raised = requireArchetypeFixture(reader.read({ type: "pose", state }));
  const [outer, inner] = [stationerySite(raised, "outside"), stationerySite(raised, "inside")];
  near(outer.frame.translation.y - outside.translation.y, 0.1, "the outer hand rises with the rim");
  near(inner.frame.translation.y - inside.translation.y, 0.1, "the inner hand rises with the rim");
  // A wall 50 mm high and 8 mm thick keeps its clay when it stands 150 mm high.
  near(outer.frame.translation.z - inner.frame.translation.z, 0.008 / 3, "the raised wall is thinner");
  near(archetypeExtent(reader, "y", ["wall"], state).low, archetypeExtent(reader, "y", ["lump"]).high, "the wall on the lump");
});
