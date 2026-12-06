import type { IAutoMovieGaitTable } from "@automovie/interface";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { elevationQuadrupedGaitAdmission } from "./elevationQuadrupedGaitAdmission";

describe("elevationQuadrupedGaitAdmission", (): void => {
  test("adds nothing for an absent elevation", (): void => {
    assert.deepEqual(elevationQuadrupedGaitAdmission(undefined, "table.gaits.trot"), {});
  });

  test("copies both closed ends of the unit interval", (): void => {
    const elevation: IAutoMovieGaitTable.IPair = { fore: 0, hind: 1 };
    const admitted: Pick<AutoMovieArchetypeQuadrupedGait.IGait, "elevation"> =
      elevationQuadrupedGaitAdmission(elevation, "table.gaits.trot");
    assert.deepEqual(admitted, { elevation: { fore: 0, hind: 1 } });
    assert.notEqual(admitted.elevation, elevation);
  });

  test("refuses each coordinate outside zero through one on its own axis", (): void => {
    for (const [elevation, axis] of [
      [{ fore: -0.25, hind: 0.5 }, "table.gaits.trot.elevation.fore"],
      [{ fore: 0.5, hind: 1.25 }, "table.gaits.trot.elevation.hind"],
    ] as const)
      assert.throws(
        (): unknown => elevationQuadrupedGaitAdmission(elevation, "table.gaits.trot"),
        (error: unknown): boolean =>
          error instanceof AutoMovieArchetypeRefusal && error.axis === axis,
        axis,
      );
  });
});
