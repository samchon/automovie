import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeToothbrush } from "./AutoMovieArchetypeToothbrush";

describe("AutoMovieArchetypeToothbrush", (): void => {
  test("ends the handle in a short head as wide as the handle, its bristle face on top", (): void => {
    for (const seed of [0, 1, 2]) {
      const brush = requireArchetypeFixture(AutoMovieArchetypeToothbrush.create({}, seed));
      const head = archetypeExtent(brush, "z", ["head"]);
      assert.ok(head.size < archetypeExtent(brush, "z", ["handle"]).size, `${seed} a head shorter than the handle`);
      assert.ok(Math.abs(head.high - archetypeExtent(brush, "z").high) <= 1e-12, `${seed} the head ends the brush`);
      assert.ok(Math.abs(archetypeExtent(brush, "x", ["head"]).size - archetypeExtent(brush, "x", ["handle"]).size) <= 1e-12, `${seed} as wide as the handle`);
      assert.ok(Math.abs(brush.affordance("face").frame.translation.y - archetypeExtent(brush, "y", ["head"]).high) <= 1e-12, `${seed} the face on top`);
    }
  });
});
