import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";
import { collectedQuadrupedGaitAdmission } from "./collectedQuadrupedGaitAdmission";

describe("collectedQuadrupedGaitAdmission", (): void => {
  test("adds nothing for an absent map", (): void => {
    assert.deepEqual(collectedQuadrupedGaitAdmission(undefined, ["walk"], []), {});
  });

  test("copies an explicit gait collected out of an ordered gait", (): void => {
    const map: AutoMovieArchetypeQuadrupedGait.ITable["collected"] = { piaffe: "trot" };
    const admitted: Pick<AutoMovieArchetypeQuadrupedGait.ITable, "collected"> =
      collectedQuadrupedGaitAdmission(map, ["walk", "trot"], ["piaffe"]);
    assert.deepEqual(admitted, { collected: { piaffe: "trot" } });
    assert.notEqual(admitted.collected, map);
  });

  test("refuses a key that is not explicit-only and a parent that is not ordered", (): void => {
    for (const [label, map, axis] of [
      ["an ordered key", { trot: "walk" }, "table.collected.trot"],
      ["an explicit parent", { piaffe: "passage" }, "table.collected.piaffe"],
    ] as const)
      assert.throws(
        (): unknown =>
          collectedQuadrupedGaitAdmission(map, ["walk", "trot"], ["piaffe", "passage"]),
        (error: unknown): boolean =>
          error instanceof AutoMovieArchetypeRefusal && error.axis === axis,
        label,
      );
  });
});
