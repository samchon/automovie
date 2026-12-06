import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeGoal } from "../../sport/AutoMovieArchetypeGoal";
import type { AutoMovieArchetypeTennisNet } from "../../sport/AutoMovieArchetypeTennisNet";
import { GOAL_BUILD_UNITS } from "./GOAL_BUILD_UNITS";
import { buildTennisCourtNet } from "./buildTennisCourtNet";

/** ITF Rules of Tennis, Rule 3: the doubles court 10.97 m wide, the net 0.914 m at the centre and 1.07 m at the posts, the posts' centres 0.914 m outside the court, posts at most 15 cm square. */
const D = { width: 10.97, height: 0.914, post: 1.07, offset: 0.914, bar: 0.15 };

function net() {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeTennisNet.Affordance, AutoMovieArchetypeGoal.Dimension>({
    material: "composite",
    name: "net",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeGoal.Dimension>("goal", GOAL_BUILD_UNITS, undefined),
  });
  buildTennisCourtNet(builder, D);
  return builder.build(1);
}

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, ${expected} expected`);
}

describe("buildTennisCourtNet", (): void => {
  test("stands the posts' centres 0.914 m outside the doubles court, on the floor", (): void => {
    const model = net();
    for (const [part, sign] of [["post-left", 1], ["post-right", -1]] satisfies [string, number][]) {
      const x = archetypeExtent(model, "x", [part]);
      near((x.low + x.high) / 2, sign * (D.width / 2 + D.offset), `${part} centre`);
      near(x.size, D.bar, `${part} square`);
      near(archetypeExtent(model, "y", [part]).low, 0, `${part} on the floor`);
    }
  });

  test("runs the cord from 1.07 m at each post down to 0.914 m at the centre strap", (): void => {
    const model = net();
    for (const cord of ["cord-left", "cord-right"]) {
      // The cord's end discs reach at most its 4 mm radius past its axis.
      const y = archetypeExtent(model, "y", [cord]);
      assert(y.high >= D.post && y.high <= D.post + 0.004, `${cord} at the post: ${y.high}`);
      assert(y.low <= D.height && y.low >= D.height - 0.004, `${cord} at the centre: ${y.low}`);
    }
    const top = model.affordance("top");
    assert.deepEqual(top.frame.translation, { x: 0, y: D.height, z: 0 });
    assert.equal(top.kind, "ledge");
  });

  test("blocks the ball with solid panels from post to post under the centre height", (): void => {
    const model = net();
    near(archetypeExtent(model, "x", ["net-left", "net-right"]).size, D.width + 2 * D.offset, "panel span");
    near(archetypeExtent(model, "y", ["net-left"]).high, D.height, "panel top");
  });
});
