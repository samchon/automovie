import { nclose } from "../../../../test/src/features/internal/nclose";
import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeQuadrupedGait as gait } from "../index";

test("the gait clock applies height similarity, duty fractions and lead rebasing", (): void => {
  /** The provided scale, interpolation and contact ratios are exactly dyadic. */
  const EXACT_DYADIC_TOLERANCE: number = 0;

  const source: gait.ClockSource = {
    archetype: "analytic gait",
    table: {
      limbs: gait.LIMBS,
      order: ["canter"],
      reference: 1,
      hysteresis: 0,
      follow: { fore: 0, hind: 0 },
      gaits: {
        canter: {
          rows: [
            { speed: 2, stride: 1, deviation: 1 / 4, stance: 1 / 2 },
            {
              speed: 6,
              stride: 3,
              deviation: 3 / 4,
              stance: 3 / 4,
              hindStance: 5 / 4,
            },
          ],
          phases: {
            leftFore: 0,
            rightFore: 1 / 4,
            leftHind: 1 / 2,
            rightHind: 3 / 4,
          },
          bob: 0,
          nod: { range: 0, timing: "lead" },
          fold: { fore: 0, hind: 0 },
          lift: { fore: 0, hind: 0 },
        },
      },
    },
  };
  const similar: gait.ITiming = gait.timing(source, "canter", 8, 1 / 2, 4);
  const absolute: gait.ITiming = gait.timing(
    { ...source, table: { ...source.table, scaling: "absolute" } },
    "canter",
    4,
    1 / 2,
    4,
  );
  assert.equal(
    nclose(similar.stride, 9 / 2, EXACT_DYADIC_TOLERANCE) &&
      nclose(similar.deviation, 1, EXACT_DYADIC_TOLERANCE) &&
      nclose(similar.duty, 5 / 16, EXACT_DYADIC_TOLERANCE) &&
      similar.hindDuty !== undefined &&
      nclose(similar.hindDuty, 7 / 16, EXACT_DYADIC_TOLERANCE),
    true,
    "similar clock scales time, but not the two duties",
  );
  assert.equal(
    nclose(absolute.stride, 9 / 4, EXACT_DYADIC_TOLERANCE) &&
      nclose(absolute.deviation, 1 / 2, EXACT_DYADIC_TOLERANCE),
    true,
    "absolute clock retains declared time and spread",
  );
  assert.throws(
    (): unknown =>
    gait.timing(source, "canter", 1),
    (): boolean => true,
    "speed below gait range",
  );
  assert.throws(
    (): unknown =>
    gait.timing(source, "canter", 4, 2),
    (): boolean => true,
    "tempo above the range",
  );
  assert.throws(
    (): unknown =>
    gait.timing(source, "canter", 4, 0, 0),
    (): boolean => true,
    "height must be positive",
  );

  const left: gait.IStride = { gait: "canter", lead: "left" };
  const right: gait.IStride = { gait: "canter", lead: "right" };
  assert.equal(
    nclose(
      gait.phase(source, left, "rightFore"),
      1 / 4,
      EXACT_DYADIC_TOLERANCE,
    ),
    true,
    "left lead uses the declared phase",
  );
  assert.equal(
    nclose(gait.phase(source, right, "leftFore"), 0, EXACT_DYADIC_TOLERANCE) &&
      nclose(
        gait.phase(source, right, "rightFore"),
        3 / 4,
        EXACT_DYADIC_TOLERANCE,
      ) &&
      nclose(
        gait.phase(source, right, "leftHind"),
        1 / 2,
        EXACT_DYADIC_TOLERANCE,
      ) &&
      nclose(
        gait.phase(source, right, "rightHind"),
        1 / 4,
        EXACT_DYADIC_TOLERANCE,
      ),
    true,
    "right lead mirrors and rebases",
  );
});
