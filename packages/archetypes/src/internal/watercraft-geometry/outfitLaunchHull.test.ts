import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeBoat } from "../../vehicles/AutoMovieArchetypeBoat";
import { BOAT_RECIPE_UNITS } from "./BOAT_RECIPE_UNITS";
import { outfitLaunchHull } from "./outfitLaunchHull";

function near(actual: number | undefined, expected: number): void {
  assert.ok(actual !== undefined, `${expected} is stated`);
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

describe("outfitLaunchHull", (): void => {
  test("spaces the Peake boat's five thwarts 28 in apart about amidships, 7 in under the gunwale, facing aft", (): void => {
    const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeBoat.Affordance, AutoMovieArchetypeBoat.Dimension>({
      id: "boat",
      name: "pulling boat",
      material: "composite",
      draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeBoat.Dimension>("boat", BOAT_RECIPE_UNITS, undefined),
    });
    // A 2 m beam launch with its gunwale at 0.5 m.
    outfitLaunchHull(builder, { d: {}, length: 8, beam: 2, bottom: -0.45, gunwale: 0.5, stern: 0.6 });
    const launch = builder.build(1000);
    assert.deepEqual(
      launch.affordances.map((site: IAutoMovieAffordance): string => site.id),
      ["thwart0", "thwart1", "thwart2", "thwart3", "thwart4"],
    );
    launch.affordances.forEach((seat: IAutoMovieAffordance, k: number): void => {
      near(seat.frame.translation.y, 0.5 - 0.1778);
      // Each board is centred on its station, its front edge half a thwart's depth aft.
      near(seat.frame.translation.z, (k - 2) * 0.7112 - 0.115);
      near(seat.width, 1.8);
      near(AutoMovieArchetypeFrame.axis(seat.frame, "z").z, -1);
    });
  });
});
