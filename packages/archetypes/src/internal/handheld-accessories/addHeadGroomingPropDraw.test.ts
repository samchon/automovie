import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { GROOMING_PROP_DRAW_UNITS } from "./GROOMING_PROP_DRAW_UNITS";
import type { GroomingPropDrawAddHeadContact } from "./GroomingPropDrawAddHeadContact";
import type { GroomingPropDrawDimension } from "./GroomingPropDrawDimension";
import { addHeadGroomingPropDraw } from "./addHeadGroomingPropDraw";

function headed(length: number, width: number, head: number, across: number) {
  const builder: AutoMovieArchetypeBuilder<GroomingPropDrawAddHeadContact, GroomingPropDrawDimension> =
    new AutoMovieArchetypeBuilder<GroomingPropDrawAddHeadContact, GroomingPropDrawDimension>({
      material: "composite",
      name: "headed",
      draw: new AutoMovieArchetypeDrawSession<GroomingPropDrawDimension>("headed", GROOMING_PROP_DRAW_UNITS, undefined),
    });
  addHeadGroomingPropDraw(builder, { length, width, head, across }, { handle: "#000000", head: "#ffffff" });
  return builder.build(0.02);
}

describe("addHeadGroomingPropDraw", (): void => {
  test("runs the handle from the origin to the head, which ends the length", (): void => {
    for (const [length, width, head, across] of [
      [0.19, 0.012, 0.028, 0.012],
      [0.137, 0.01, 0.015, 0.04],
    ] satisfies [number, number, number, number][]) {
      const prop = headed(length, width, head, across);
      const handle = archetypeExtent(prop, "z", ["handle"]);
      const top = archetypeExtent(prop, "z", ["head"]);
      assert.ok(Math.abs(handle.low) <= 1e-12 && Math.abs(handle.high - (length - head)) <= 1e-12);
      assert.ok(Math.abs(top.low - (length - head)) <= 1e-12 && Math.abs(top.high - length) <= 1e-12);
      assert.ok(Math.abs(archetypeExtent(prop, "x", ["head"]).size - across) <= 1e-12);
      assert.ok(Math.abs(archetypeExtent(prop, "y").low) <= 1e-12, "rests on Y zero");
    }
  });

  test("grips the handle over its whole length and faces the head's top", (): void => {
    const prop = headed(0.19, 0.012, 0.028, 0.012);
    const grip = prop.affordance("grip");
    assert.ok(Math.abs(grip.frame.translation.z - (0.19 - 0.028) / 2) <= 1e-12);
    assert.ok(Math.abs((grip.length ?? 0) - (0.19 - 0.028)) <= 1e-12);
    assert.equal(grip.aperture, 0.012);
    const face = prop.affordance("face");
    const head = { y: archetypeExtent(prop, "y", ["head"]), z: archetypeExtent(prop, "z", ["head"]) };
    assert.ok(Math.abs(face.frame.translation.y - head.y.high) <= 1e-12);
    assert.ok(Math.abs(face.frame.translation.z - (head.z.low + head.z.high) / 2) <= 1e-12);
    assert.ok(Math.abs((face.depth ?? 0) - head.z.size) <= 1e-12);
  });
});
