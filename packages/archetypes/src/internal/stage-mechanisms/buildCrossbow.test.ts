import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeBow } from "../../weapons/AutoMovieArchetypeBow";
import { BOW_UNITS } from "../stage-prop-geometry/BOW_UNITS";
import { buildCrossbow } from "./buildCrossbow";

function crossbow(length: number, brace: number) {
  const builder: AutoMovieArchetypeBuilder<AutoMovieArchetypeBow.Affordance, AutoMovieArchetypeBow.Dimension> = new AutoMovieArchetypeBuilder({
    name: "crossbow",
    material: "composite",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeBow.Dimension>("bow", BOW_UNITS, undefined),
  });
  return buildCrossbow(builder, { length, brace, depth: 0.06, mass: 7 });
}

test("braces the bow's tips level with the string at rest, its centre a brace height ahead", (): void => {
  const bow = crossbow(0.7, 0.12);
  const nock = bow.affordance("nock").frame.translation;
  const rail = bow.affordance("rail").frame.translation;
  assert.equal(rail.y, nock.y);
  assert.ok(Math.abs(rail.z - nock.z - 0.12) <= 1e-15);
  for (const [id, sign] of [["upperLimb", 1], ["lowerLimb", -1]] satisfies ["upperLimb" | "lowerLimb", number][]) {
    const limb = bow.parts.find((part): boolean => part.id === id);
    if (limb?.geometry.type !== "primitive" || limb.geometry.shape.type === "box" || limb.transform === null) assert.fail(id);
    const axis = AutoMovieEngineQuaternion.rotateVector(limb.transform.rotation, { x: 0, y: 1, z: 0 });
    const tip = { x: limb.transform.translation.x + (axis.x * Math.hypot(0.35, 0.12)) / 2, z: limb.transform.translation.z + (axis.z * Math.hypot(0.35, 0.12)) / 2 };
    assert.ok(Math.abs(tip.x - sign * 0.35) <= 1e-12, id);
    assert.ok(Math.abs(tip.z - nock.z) <= 1e-12, id);
  }
});

test("draws the string its whole travel over the crank's whole turning", (): void => {
  const bow = crossbow(0.7, 0.12);
  const crank = bow.affordance("crank");
  const string = bow.affordance("string");
  if (string.follows?.type !== "ratio") assert.fail("string follows the crank");
  assert.equal(string.follows.id, "crank");
  assert.ok(Math.abs(string.follows.ratio * (crank.travel ?? Number.NaN) - (string.travel ?? Number.NaN)) <= 1e-15);
});

test("swings both bow halves by the same table to their last turn and weighs the whole", (): void => {
  const bow = crossbow(0.7, 0.12);
  const upper = bow.affordance("upperLimb");
  const lower = bow.affordance("lowerLimb");
  if (upper.follows?.type !== "table" || lower.follows?.type !== "table") assert.fail("limbs follow the string");
  assert.deepEqual(upper.follows.table, lower.follows.table);
  assert.equal(upper.travel, upper.follows.table.at(-1)?.follower);
  assert.equal(bow.properties.mass, 7);
});
