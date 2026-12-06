import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { resolveModelPartFriction } from "./resolveModelPartFriction";

test("reads the measured pair for a part's declared surface", (): void => {
  // OpenStax University Physics Table 6.1: rubber on dry concrete, 1.0 static and 0.7 kinetic.
  const pair = resolveModelPartFriction("rubber", "sample", "a sample", "tyre", { tyre: "rubber" }, "concrete");
  assert.equal(pair.static, 1);
  assert.equal(pair.kinetic, 0.7);
});

test("refuses a part that declares no surface, naming the parts that do", (): void => {
  assert.throws(() => resolveModelPartFriction(null, "sample", "a sample", "frame", { tyre: "rubber" }, "concrete"), {
    name: "AutoMovieArchetypeRefusal",
    archetype: "sample",
  });
});
