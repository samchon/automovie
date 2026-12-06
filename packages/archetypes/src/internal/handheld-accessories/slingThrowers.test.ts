import { AutoMovieEngineVector3 } from "@automovie/engine";

import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeLongTool } from "../../props/AutoMovieArchetypeLongTool";
import { LONG_IMPLEMENT_DRAW_UNITS } from "../hand-tool-geometry/LONG_IMPLEMENT_DRAW_UNITS";
import type { ThrowersBuilder } from "./ThrowersBuilder";
import { slingThrowers } from "./slingThrowers";

function sling(length: number, pouchLength: number, pouchWidth: number, shaftDiameter: number) {
  const builder: ThrowersBuilder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeLongTool.Affordance, AutoMovieArchetypeLongTool.Dimension>({
    material: "fabric",
    name: "sling",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeLongTool.Dimension>("sling", LONG_IMPLEMENT_DRAW_UNITS, undefined),
  });
  slingThrowers(builder, { length, pouchLength, pouchWidth, shaftDiameter });
  return builder.build(0.05);
}

describe("slingThrowers", (): void => {
  test("hangs each cord straight from a pouch end to the hand, the cords' share of the length each", (): void => {
    // A 1.1 m sling with a 0.1 m pouch: two 0.5 m cords meet 0.5 m from each pouch end.
    const [length, pouch] = [1.1, 0.1];
    const thrower = sling(length, pouch, 0.06, 0.006);
    const hand: number = thrower.affordance("grip").frame.translation.y;
    const cord: number = (length - pouch) / 2;
    assert.ok(Math.abs(hand - Math.sqrt(cord ** 2 - (pouch / 2) ** 2)) <= 1e-12);
    assert.ok(
      Math.abs(AutoMovieEngineVector3.distance({ x: 0, y: 0, z: pouch / 2 }, { x: 0, y: hand, z: 0 }) - cord) <= 1e-12,
      "each cord spans its share",
    );
    assert.ok(Math.abs(thrower.affordance("release").frame.translation.y - hand) <= 1e-12, "the knot at the hand too");
  });

  test("puts the finger loop and release knot side by side across the hand and the stone's seat on the pouch", (): void => {
    const thrower = sling(0.9, 0.08, 0.05, 0.004);
    const loop = thrower.affordance("grip").frame.translation;
    const knot = thrower.affordance("release").frame.translation;
    assert.ok(loop.x > 0 && knot.x < 0, "on opposite sides of the hand");
    assert.ok(Math.abs(loop.x - knot.x - (0.025 + 0.015) / 2) <= 1e-12, "the 25 mm loop and the 15 mm knot touch");
    const pouch = archetypeExtent(thrower, "y", ["pouch"]);
    assert.ok(Math.abs(thrower.affordance("pouch").frame.translation.y - pouch.high) <= 1e-12);
  });
});
