import { TestValidator } from "@nestia/e2e";

import { PhysicalDisturbance } from "../../../../tooling/test-runner/src/support/engine/PhysicalDisturbance";
import { PhysicalModelFixtures } from "../../../../tooling/test-runner/src/support/engine/PhysicalModelFixtures";
import { PhysicalTolerance } from "../../../../tooling/test-runner/src/support/engine/PhysicalTolerance";

/**
 * The pushes the disturbance tests state lie where the inverted pendulum puts
 * them, checked once here so no simulation repeats it.
 *
 * Scenarios, for the four-support primitive and the same body on two diagonal
 * supports, forward and sideways:
 *
 * 1. Ceiling: the in-place bound never exceeds what the centre of pressure held at
 *    the support's edge through the whole 0.1 s pulse absorbs, m omega b (omega
 *    T) / (1 - e^(-omega T)), b the distance to the edge (Hof et al. 2005, Eq.
 *    3 integrated over the pulse): no stance law beats the edge.
 * 2. Order: sustained (half the in-place bound) < in-place < any-step < fall (one
 *    and a half times the any-step bound), and the four-support primitive's
 *    forward recover push lies strictly inside its one-step window.
 * 3. Anchor: the primitive's forward one-step bound lies within Koolen et al.'s
 *    Eq. 25 for the step times the literature reports, 0.3 to 0.6 s (Khadiv et
 *    al. 2017, Section V; Pratt et al., M2V2, IX-B).
 *
 * @evidence contracts/development/common.md#meaningful-documentation Defines sustained, in-place, one-step and fall impulse ranges for forward and lateral support patterns.
 * @evidence contracts/development/testing.md#behavioral-verification Computes disturbance bounds for four feet and two diagonal feet without running the simulator.
 * @evidence contracts/development/testing.md#independent-expectations Integrating the inverted pendulum over the 0.1 s pulse supplies the upper bound. Literature step times 0.3–0.6 s bound the independently computed forward capture threshold.
 */
export function test_engine_physics_physical_disturbance_bounds(): void {
  const failures: string[] = [];
  const subjects: [string, PhysicalDisturbance.ISubject][] = [
    [
      "two",
      PhysicalDisturbance.planted(PhysicalModelFixtures.quadrupod(), {
        "support-0": ["support-0"],
        "support-3": ["support-3"],
      }),
    ],
    ["quad", PhysicalDisturbance.planted(PhysicalModelFixtures.quadrupod())],
  ];
  const T: number = 0.1;
  for (const [name, subject] of subjects)
    for (const axis of ["z", "x"] as const) {
      const label: string = `${name}/${axis}`;
      const pushes: PhysicalDisturbance.IPushes = PhysicalDisturbance.bounds(
        subject,
        axis,
      );
      const { mass, omega, from, high } = PhysicalDisturbance.pendulum(
        subject,
        axis,
      );
      const ceiling: number =
        (mass * omega * (high - from) * (omega * T)) /
        (1 - Math.exp(-omega * T));
      if (!(pushes.place > 0 && pushes.place <= ceiling * (1 + CEILING_SLACK)))
        failures.push(
          `${label}: in-place bound ${pushes.place} N s outside (0, ${ceiling}]`,
        );
      const sustained: number = PhysicalDisturbance.impulse(
        subject,
        "sustained",
        axis,
      );
      const fall: number = PhysicalDisturbance.impulse(subject, "fall", axis);
      if (
        !(
          sustained < pushes.place &&
          pushes.place < pushes.any &&
          pushes.any < fall
        )
      )
        failures.push(
          `${label}: pushes out of order ${JSON.stringify(pushes)}`,
        );
      // The four-support primitive's forward push has a one-step window, the
      // recover case's; on two diagonal supports the remaining one stands
      // behind the centre of mass, so a step leaves none.
      if (axis === "z" && name === "quad") {
        const recover: number = PhysicalDisturbance.impulse(
          subject,
          "recover",
          axis,
        );
        if (!(pushes.place < recover && recover < pushes.step))
          failures.push(
            `${label}: recover push ${recover} N s outside the one-step window ${JSON.stringify(pushes)}`,
          );
        const slow: number = PhysicalDisturbance.window(
          subject,
          axis,
          0.6,
        ).step;
        const fast: number = PhysicalDisturbance.window(
          subject,
          axis,
          0.3,
        ).step;
        if (
          !(
            pushes.step >= slow - PhysicalTolerance.ACCUMULATED &&
            pushes.step <= fast + PhysicalTolerance.ACCUMULATED
          )
        )
          failures.push(
            `${label}: one-step bound ${pushes.step} N s outside Koolen's Eq. 25 at 0.3-0.6 s, [${slow}, ${fast}]`,
          );
      }
    }
  TestValidator.equals("disturbance bounds", failures, []);
}

/**
 * The relative slack a stated push may stand past its closed-form ceiling: a
 * thousandth, for the pendulum's discretised readings of the subject.
 */
const CEILING_SLACK: number = 1e-3;
