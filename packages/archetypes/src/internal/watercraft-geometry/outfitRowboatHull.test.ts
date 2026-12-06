import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeBoat } from "../../vehicles/AutoMovieArchetypeBoat";
import { BOAT_RECIPE_UNITS } from "./BOAT_RECIPE_UNITS";
import { outfitRowboatHull } from "./outfitRowboatHull";

type Boat = ReturnType<AutoMovieArchetypeBuilder<AutoMovieArchetypeBoat.Affordance, AutoMovieArchetypeBoat.Dimension>["build"]>;

function near(actual: number | undefined, expected: number): void {
  assert.ok(actual !== undefined, `${expected} is stated`);
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

/** A 4 m rowboat of 1.4 m beam, its gunwale at 0.24 m and its transom 0.6 m wide. */
function rowboat(): Boat {
  const builder = new AutoMovieArchetypeBuilder<AutoMovieArchetypeBoat.Affordance, AutoMovieArchetypeBoat.Dimension>({
    id: "boat",
    name: "rowboat",
    material: "composite",
    draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeBoat.Dimension>("boat", BOAT_RECIPE_UNITS, undefined),
  });
  outfitRowboatHull(builder, {
    d: { beam: 1.4, depth: 0.42, draft: 0.18, bladeLength: 0.55, bladeWidth: 0.16 },
    length: 4,
    beam: 1.4,
    bottom: -0.18,
    gunwale: 0.24,
    stern: 0.3,
  });
  return builder.build(100);
}

describe("outfitRowboatHull", (): void => {
  test("sets the rowing thwart 0.17 spans under the locks and 0.22 spans aft, the rower facing aft at work", (): void => {
    const seat: IAutoMovieAffordance = rowboat().affordance("thwart0");
    // The locks stand 0.05 m over the gunwale: 0.29 - 0.17 * 1.4.
    near(seat.frame.translation.y, 0.052);
    near(seat.frame.translation.z, 0.308);
    near(seat.width, 1.33);
    near(AutoMovieArchetypeFrame.axis(seat.frame, "z").z, -1);
    assert.equal(seat.workingSeat, true);
  });

  test("puts the forward thwart 32 in ahead of it and the stern seat 0.6 m in from the transom", (): void => {
    const boat: Boat = rowboat();
    const forward: IAutoMovieAffordance = boat.affordance("thwart1");
    near(forward.frame.translation.y, 0.052);
    near(forward.frame.translation.z, 0.308 + 0.8128);
    near(forward.width, 1.12);
    assert.equal(forward.workingSeat, undefined);
    const stern: IAutoMovieAffordance = boat.affordance("sternSeat");
    near(stern.frame.translation.z, -1.4);
    near(stern.width, 0.6);
    near(AutoMovieArchetypeFrame.axis(stern.frame, "z").z, 1);
  });

  test("ships the oars in their locks", (): void => {
    assert.deepEqual(
      rowboat().affordances.map((site: IAutoMovieAffordance): string => site.id).filter((id: string): boolean => id.includes("Oar")),
      ["leftOarlock", "leftOar", "rightOarlock", "rightOar"],
    );
  });
});
