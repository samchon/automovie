import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { camelQuadrupedLocomotionArchetype } from "./camelQuadrupedLocomotionArchetype";

describe("camelQuadrupedLocomotionArchetype", (): void => {
  test("orders the authored pace above the walk with coincident lateral pairs", (): void => {
    const table: AutoMovieArchetypeQuadrupedGait.ITable = camelQuadrupedLocomotionArchetype({
      pace: [{ speed: 3, stride: 0.9, foreStance: 0.3, hindStance: 0.3 }],
    });
    assert.deepEqual(table.order, ["walk", "pace"]);
    const pace: AutoMovieArchetypeQuadrupedGait.IGait | undefined = table.gaits.pace;
    assert.ok(pace !== undefined);
    // A pace lands each side's fore and hind together, half a stride apart.
    assert.equal(pace.phases.leftHind, pace.phases.leftFore);
    assert.equal(pace.phases.rightHind, pace.phases.rightFore);
    assert.equal(pace.phases.rightFore - pace.phases.leftFore, 0.5);
    assert.deepEqual(pace.change, { type: "speed", speed: 3 });
  });

  test("refuses a pace clock at or below the walk's starting speed", (): void => {
    assert.throws(
      (): unknown =>
        camelQuadrupedLocomotionArchetype({
          pace: [{ speed: 0.5, stride: 0.9, foreStance: 0.3, hindStance: 0.3 }],
        }),
      (error: unknown): boolean =>
        error instanceof AutoMovieArchetypeRefusal && error.axis === "table.gaits.pace.rows",
    );
  });
});
