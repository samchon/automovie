import { assert, test } from "../../../../test/src/support/unit";
import { prepareTimingQuadrupedGaitArchetype } from "../internal/quadruped-gait/prepareTimingQuadrupedGaitArchetype";
import { AutoMovieArchetypeQuadrupedGait } from "./AutoMovieArchetypeQuadrupedGait";

/** A one-row walk table at reference height 1 m. */
const SOURCE: AutoMovieArchetypeQuadrupedGait.ClockSource = {
  archetype: "analytic gait",
  table: {
    limbs: AutoMovieArchetypeQuadrupedGait.LIMBS,
    order: ["walk"],
    reference: 1,
    hysteresis: 0,
    follow: { fore: 0, hind: 0 },
    gaits: {
      walk: {
        rows: [{ speed: 1, stride: 1, deviation: 0, stance: 1 / 2 }],
        phases: { leftFore: 0, rightFore: 1 / 2, leftHind: 3 / 4, rightHind: 1 / 4 },
        bob: 0,
        nod: { range: 0, timing: "lead" },
        fold: { fore: 0, hind: 0 },
        lift: { fore: 0, hind: 0 },
      },
    },
  },
};

test("prepareTiming delegates to prepareTimingQuadrupedGaitArchetype", (): void => {
  assert.deepEqual(
    AutoMovieArchetypeQuadrupedGait.prepareTiming(SOURCE, "walk", 1, 1)(1),
    prepareTimingQuadrupedGaitArchetype(SOURCE, "walk", 1, 1)(1),
  );
});
