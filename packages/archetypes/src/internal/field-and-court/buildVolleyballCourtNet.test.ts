import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeGoal } from "../../sport/AutoMovieArchetypeGoal";
import type { AutoMovieArchetypeVolleyballNet } from "../../sport/AutoMovieArchetypeVolleyballNet";
import { GOAL_BUILD_UNITS } from "./GOAL_BUILD_UNITS";
import { buildVolleyballCourtNet } from "./buildVolleyballCourtNet";

/** FIVB Official Volleyball Rules 2.1-2.4: a 9 m court, the net 1 m deep and 9.5 to 10 m long, its top 2.43 m for men, the posts 0.5 to 1 m outside the side lines and 2.55 m tall, the antennae 80 cm above the net. */
const D = { width: 10, board: 1, height: 2.43, offset: 0.75, post: 2.55 };

function net() {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeVolleyballNet.Affordance, AutoMovieArchetypeGoal.Dimension>({
    material: "composite",
    name: "net",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeGoal.Dimension>("goal", GOAL_BUILD_UNITS, undefined),
  });
  buildVolleyballCourtNet(builder, D);
  return builder.build(1);
}

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, ${expected} expected`);
}

describe("buildVolleyballCourtNet", (): void => {
  test("hangs the net its depth below its top height, its length across the court", (): void => {
    const model = net();
    near(archetypeExtent(model, "y", ["net"]).high, D.height, "net top");
    near(archetypeExtent(model, "y", ["net"]).size, D.board, "net depth");
    near(archetypeExtent(model, "x", ["net"]).size, D.width, "net length");
    const top = model.affordance("top");
    assert.deepEqual(top.frame.translation, { x: 0, y: D.height, z: 0 });
    assert.equal(top.length, D.width);
  });

  test("raises an antenna at each side line from the net's foot to 80 cm above its top", (): void => {
    const model = net();
    for (const [part, sign] of [["antenna-left", 1], ["antenna-right", -1]] satisfies [string, number][]) {
      const x = archetypeExtent(model, "x", [part]);
      near((x.low + x.high) / 2, sign * 4.5, `${part} on the side line`);
      near(archetypeExtent(model, "y", [part]).high, D.height + 0.8, `${part} top`);
      near(archetypeExtent(model, "y", [part]).low, D.height - D.board, `${part} foot`);
    }
  });

  test("stands the posts the offset outside the side lines, 2.55 m tall from the floor", (): void => {
    const model = net();
    for (const [part, sign] of [["post-left", 1], ["post-right", -1]] satisfies [string, number][]) {
      const x = archetypeExtent(model, "x", [part]);
      near((x.low + x.high) / 2, sign * (4.5 + D.offset), `${part} outside the line`);
      near(archetypeExtent(model, "y", [part]).low, 0, `${part} on the floor`);
      near(archetypeExtent(model, "y", [part]).high, D.post, `${part} height`);
    }
    assert.equal(model.affordance("leftPost").symmetry, "round");
  });
});
