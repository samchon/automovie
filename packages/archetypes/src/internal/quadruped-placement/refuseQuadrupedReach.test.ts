import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { refuseQuadrupedReach } from "./refuseQuadrupedReach";

describe("refuseQuadrupedReach", (): void => {
  test("turns a solver's range failure into a trajectory refusal at the second", (): void => {
    const refusal = refuseQuadrupedReach("horse", 2.5, new RangeError("foothold out of reach"));
    assert.ok(refusal instanceof AutoMovieArchetypeRefusal);
    assert.equal(refusal.kind, "parameter");
    assert.equal(refusal.archetype, "horse");
    assert.equal(refusal.axis, "trajectory");
    assert.equal(refusal.value, 2.5);
    assert.equal(refusal.feasible, null);
    assert.ok(refusal.reason.includes("2.5 s"));
    assert.ok(refusal.reason.includes("foothold out of reach"));
  });

  test("rethrows any other failure unchanged", (): void => {
    const error = new TypeError("not a solver failure");
    assert.throws(() => refuseQuadrupedReach("horse", 1, error), (thrown: unknown) => thrown === error);
    assert.throws(() => refuseQuadrupedReach("horse", 1, "text"), (thrown: unknown) => thrown === "text");
  });
});
