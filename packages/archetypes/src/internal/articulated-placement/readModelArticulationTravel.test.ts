import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { readModelArticulationTravel } from "./readModelArticulationTravel";

test("reads resolved values in any order, including an admitted zero", (): void => {
  const travels = new Map([
    ["hinge", 0],
    ["slider", -0.25],
  ]);
  assert.deepEqual(
    ["slider", "hinge", "slider"].map((id) =>
      readModelArticulationTravel("gate", travels, id),
    ),
    [-0.25, 0, -0.25],
  );
  assert.deepEqual([...travels], [
    ["hinge", 0],
    ["slider", -0.25],
  ]);
});

test("refuses an unknown articulation with the model's ordered choices", (): void => {
  const travels = new Map([
    ["upper", 0],
    ["lower", 1],
  ]);
  assert.throws(
    () => readModelArticulationTravel("gate", travels, "missing"),
    (error: unknown): boolean => {
      assert(error instanceof AutoMovieArchetypeRefusal);
      assert.equal(error.kind, "articulation");
      assert.equal(error.archetype, "gate");
      assert.equal(error.value, "missing");
      assert.deepEqual(error.feasible, {
        kind: "alternatives",
        values: ["upper", "lower"],
      });
      return true;
    },
  );
});
