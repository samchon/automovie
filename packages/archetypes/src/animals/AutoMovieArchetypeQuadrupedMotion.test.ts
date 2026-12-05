import { assert, test } from "../../../../test/src/support/unit";
import { prepareSwingQuadrupedMotionArchetype } from "../internal/quadruped-anatomy/prepareSwingQuadrupedMotionArchetype";
import { AutoMovieArchetypeQuadrupedMotion } from "./AutoMovieArchetypeQuadrupedMotion";

test("prepareSwing delegates to prepareSwingQuadrupedMotionArchetype", (): void => {
  assert.deepEqual(
    AutoMovieArchetypeQuadrupedMotion.prepareSwing()(0.3),
    prepareSwingQuadrupedMotionArchetype()(0.3),
  );
});
