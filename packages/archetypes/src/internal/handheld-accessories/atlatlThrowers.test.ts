import { AutoMovieEngineQuaternion } from "@automovie/engine";

import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeLongTool } from "../../props/AutoMovieArchetypeLongTool";
import { LONG_IMPLEMENT_DRAW_UNITS } from "../hand-tool-geometry/LONG_IMPLEMENT_DRAW_UNITS";
import type { ThrowersBuilder } from "./ThrowersBuilder";
import { atlatlThrowers } from "./atlatlThrowers";

function atlatl(length: number, width: number, gripSetback: number, spurSetback: number) {
  const builder: ThrowersBuilder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeLongTool.Affordance, AutoMovieArchetypeLongTool.Dimension>({
    material: "wood",
    name: "atlatl",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeLongTool.Dimension>("atlatl", LONG_IMPLEMENT_DRAW_UNITS, undefined),
  });
  atlatlThrowers(builder, { length, width, gripSetback, spurSetback });
  return builder.build(0.2);
}

describe("atlatlThrowers", (): void => {
  test("lays the shaft along +Y from its butt and holds the handle over the grip setback", (): void => {
    const thrower = atlatl(0.55, 0.03, 0.12, 0.02);
    const y = archetypeExtent(thrower, "y", ["shaft"]);
    assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - 0.55) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(thrower, "x", ["shaft"]).size - 0.03) <= 1e-12);
    const grip = thrower.affordance("grip");
    assert.ok(Math.abs(grip.frame.translation.y - 0.06) <= 1e-12);
    assert.equal(grip.length, 0.12);
    assert.ok(Math.abs((grip.aperture ?? 0) - archetypeExtent(thrower, "z", ["shaft"]).size) <= 1e-12, "around the board's thickness");
  });

  test("hooks the spur on the board's face the spur setback short of its tip, facing back down the shaft", (): void => {
    const thrower = atlatl(0.6, 0.04, 0.1, 0.035);
    const spur = thrower.affordance("spur");
    const z = archetypeExtent(thrower, "z", ["shaft"]);
    assert.ok(Math.abs(spur.frame.translation.y - (0.6 - 0.035)) <= 1e-12);
    assert.ok(Math.abs(spur.frame.translation.z - z.high) <= 1e-12);
    assert.ok(Math.abs(AutoMovieEngineQuaternion.rotateVector(spur.frame.rotation, { x: 0, y: 1, z: 0 }).y + 1) <= 1e-12);
  });
});
