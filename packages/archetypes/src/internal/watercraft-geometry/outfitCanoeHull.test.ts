import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeBoat } from "../../vehicles/AutoMovieArchetypeBoat";
import { BOAT_RECIPE_UNITS } from "./BOAT_RECIPE_UNITS";
import { outfitCanoeHull } from "./outfitCanoeHull";

function near(actual: number | undefined, expected: number): void {
  assert.ok(actual !== undefined, `${expected} is stated`);
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

describe("outfitCanoeHull", (): void => {
  test("seats the bow paddler 40 in ahead and the stern paddler 50 in aft, both facing the bow", (): void => {
    const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeBoat.Affordance, AutoMovieArchetypeBoat.Dimension>({
      id: "boat",
      name: "canoe",
      material: "composite",
      draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeBoat.Dimension>("boat", BOAT_RECIPE_UNITS, undefined),
    });
    // A 0.9 m beam canoe whose seats stand 0.25 m over a bottom at -0.1 m.
    outfitCanoeHull(builder, { d: { seatHeight: 0.25 }, length: 5, beam: 0.9, bottom: -0.1, gunwale: 0.28, stern: 0 });
    const canoe = builder.build(30);
    assert.deepEqual(
      canoe.affordances.map((site: IAutoMovieAffordance): string => site.id),
      ["thwart0", "thwart1"],
    );
    for (const [id, edge, width] of [
      ["thwart0", 1.016, 0.54],
      ["thwart1", -1.27, 0.63],
    ] satisfies [AutoMovieArchetypeBoat.Affordance, number, number][]) {
      const seat: IAutoMovieAffordance = canoe.affordance(id);
      near(seat.frame.translation.y, 0.15);
      near(seat.frame.translation.z, edge);
      near(seat.width, width);
      near(AutoMovieArchetypeFrame.axis(seat.frame, "z").z, 1);
    }
  });
});
