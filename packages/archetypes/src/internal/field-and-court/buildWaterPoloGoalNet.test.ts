import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeWaterPoloGoal } from "../../sport/AutoMovieArchetypeWaterPoloGoal";
import { buildWaterPoloGoalNet } from "./buildWaterPoloGoalNet";

/** World Aquatics §20.4.2: 3 m wide, 0.90 m high, 0.075 m bars; a 0.55 m film pocket. */
const D = { width: 3, height: 0.9, bar: 0.075, depth: 0.55, mass: 35 };

function net() {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeWaterPoloGoal.Affordance, AutoMovieArchetypeWaterPoloGoal.Dimension>({
    material: "composite",
    name: "net",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeWaterPoloGoal.Dimension>("waterPoloGoal", AutoMovieArchetypeWaterPoloGoal.UNITS, undefined),
  });
  buildWaterPoloGoalNet(builder, D, D.width / 2);
  return builder.build(1);
}

function near(actual: number, expected: number, label: string): void {
  assert(Math.abs(actual - expected) <= 1e-9, `${label}: ${actual}, ${expected} expected`);
}

describe("buildWaterPoloGoalNet", (): void => {
  test("spans the mouth's width with the top cords, from the bar back to the pocket's rear", (): void => {
    const model = net();
    const tops: string[] = Array.from({ length: 24 }, (_, i) => `net-top-${i}`);
    // A sloped cord's end discs reach at most its 3 mm radius past its axis.
    near(archetypeExtent(model, "x", tops).size - 0.006, D.width, "net width");
    const z = archetypeExtent(model, "z", tops);
    assert(z.low <= -D.depth + 0.003 && z.low >= -D.depth - 0.003, `pocket rear: ${z.low}`);
    assert(z.high >= -D.bar - 0.003 && z.high <= -D.bar + 0.003, `behind the bar: ${z.high}`);
  });

  test("hangs the rear wall from the water up and closes both sides from the mouth's height", (): void => {
    const model = net();
    near(archetypeExtent(model, "y", ["net-back-0"]).low, 0, "rear from the water");
    const side: number = archetypeExtent(model, "y", ["net-left-8"]).high;
    assert(side >= D.height && side <= D.height + 0.003, `side to the mouth's height: ${side}`);
    near(archetypeExtent(model, "x", ["net-left-1"]).low + 0.003, D.width / 2, "left side on the post line");
    near(archetypeExtent(model, "x", ["net-right-1"]).high - 0.003, -D.width / 2, "right side on the post line");
  });
});
