import type { IAutoMovieResult } from "@automovie/interface";

import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import { describe, test } from "vitest";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { archetypeExtent } from "../test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../seeded-parameters/requireArchetypeFixture";
import { createStageWeaponPropArchetype } from "./createStageWeaponPropArchetype";

type Prop = Extract<ReturnType<typeof createStageWeaponPropArchetype>, IAutoMovieResult.ISuccess<unknown>>["value"];

/** Every padded silhouette at one authored display height. */
const HEIGHT: number = 1.25;
const prop = (kind: "mace" | "pike" | "shuo" | "halberd"): Prop => requireArchetypeFixture(createStageWeaponPropArchetype({ kind, height: HEIGHT }));

describe("createStageWeaponPropArchetype", (): void => {
  test("stands every model from the origin to its height, gripped on the shaft with the hand's approach", (): void => {
    for (const kind of ["mace", "pike", "shuo", "halberd"] as const) {
      const weapon: Prop = prop(kind);
      const vertical = archetypeExtent(weapon, "y");
      const shaft = archetypeExtent(weapon, "y", ["shaft"]);
      const grip = weapon.affordance("grip");
      assert.ok(nclose(vertical.low, 0) && nclose(vertical.high, HEIGHT), kind);
      assert.equal(grip.kind, "handle");
      assert.ok(grip.length != null && grip.frame.translation.y - grip.length / 2 > shaft.low && grip.frame.translation.y + grip.length / 2 < shaft.high, kind);
      assert.ok(nclose(AutoMovieArchetypeFrame.axis(grip.frame, "x").y, 1) && nclose(AutoMovieArchetypeFrame.axis(grip.frame, "y").z, -1), kind);
    }
  });

  test("tells the silhouettes apart at one height: a round mace, a pike narrower than the shuo, a one-sided halberd", (): void => {
    const width = (weapon: Prop): number => archetypeExtent(weapon, "x", ["ornament"]).size;
    const mace: Prop = prop("mace");
    assert.ok(nclose(width(mace), archetypeExtent(mace, "y", ["ornament"]).size));
    assert.ok(width(prop("pike")) < width(prop("shuo")) && width(prop("shuo")) < width(mace));
    const halberd = archetypeExtent(prop("halberd"), "x");
    assert.ok(halberd.high > 2 * -halberd.low);
  });

  test("puts the mace's contacts on the upper and forward extremes of the ornament", (): void => {
    const mace: Prop = prop("mace");
    const point = mace.affordance("point");
    const strike = mace.affordance("strike");
    assert.ok(Math.abs(point.frame.translation.y - HEIGHT) <= 1e-12);
    assert.ok(Math.abs(strike.frame.translation.z - archetypeExtent(mace, "z", ["ornament"]).high) <= 1e-12);
    assert.ok(strike.frame.translation.y > mace.affordance("grip").frame.translation.y);
  });
});
