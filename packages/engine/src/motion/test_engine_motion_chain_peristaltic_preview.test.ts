import {
  AutoMovieEngineMotionChain,
  type IAutoMovieEngineMotionChainWavePeristaltic,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Pins the axial wave and its anchoring boundary.
 *
 * Scenarios:
 *
 * 1. Unequal links take their length ratios from rest midpoint phases.
 * 2. Leading positions and velocities sum the preceding links' contributions.
 * 3. Reversed time, a still phase and edits to returned values preserve replay.
 * 4. A negative anchor duty and unrepresentable motion return typed refusals.
 *
 * @evidence contracts/development/common.md#meaningful-documentation States the sampled motion and the three refusal causes.
 * @evidence contracts/development/testing.md#behavioral-verification Calls the exported wave on an in-memory three-link chain.
 * @evidence contracts/development/testing.md#independent-expectations Uses half-turn and quarter-turn cosine values, their exact slopes, and adjacent anchor duties.
 */
export function test_engine_motion_chain_peristaltic_preview(): void {
  const props: IAutoMovieEngineMotionChainWavePeristaltic = {
    type: "peristaltic",
    links: [1, 1, 2],
    wavelength: 4,
    frequency: 2,
    phase: 1 / 8,
    strain: 1 / 2,
    duty: 0,
  };
  const wave = AutoMovieEngineMotionChain.wave;
  const admitted = wave(props);
  if (!admitted.success) throw new Error(admitted.fix);
  const preview = admitted.value;
  const tolerance: number = 1e-12;
  const origin: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

  const frame = preview.at(1 / 8);
  const rate = preview.rate(1 / 8);
  const initial = preview.stretch(0);
  TestValidator.predicate(
    "phase speed and midpoint ratios include the unequal final link",
    preview.speed === 8 &&
      preview.advance === 0 &&
      initial.length === 3 &&
      nclose(initial[0]!, 1, tolerance) &&
      nclose(initial[1]!, 3 / 4, tolerance) &&
      nclose(initial[2]!, (3 - Math.SQRT1_2) / 4, tolerance) &&
      nclose(preview.stretch(1 / 4)[0]!, 1 / 2, tolerance),
  );
  TestValidator.predicate(
    "frames stay axial and leading rates sum only earlier links",
    vclose(frame[0]!.position, origin, tolerance) &&
      vclose(frame[1]!.position, { ...origin, z: -3 / 4 }, tolerance) &&
      vclose(frame[2]!.position, { ...origin, z: -7 / 4 }, tolerance) &&
      frame.every((link) =>
        qclose(link.rotation, { ...origin, w: 1 }, tolerance),
      ) &&
      vclose(rate[0]!, origin, tolerance) &&
      vclose(rate[1]!, { ...origin, z: Math.PI }, tolerance) &&
      vclose(rate[2]!, { ...origin, z: Math.PI }, tolerance),
  );

  frame[2]!.position.z = 100;
  rate[2]!.z = 100;
  initial[0] = 100;
  preview.at(1 / 4);
  const reversed = wave({ ...props, frequency: -2 });
  const still = wave({ ...props, frequency: 0 });
  TestValidator.predicate(
    "absolute seconds, reverse phase and returned copies preserve replay",
    vclose(preview.at(5 / 8)[2]!.position, { ...origin, z: -7 / 4 }, tolerance) &&
      vclose(preview.rate(1 / 8)[2]!, { ...origin, z: Math.PI }, tolerance) &&
      nclose(preview.stretch(0)[0]!, 1, tolerance) &&
      reversed.success &&
      reversed.value.speed === -8 &&
      vclose(
        reversed.value.at(-1 / 8)[2]!.position,
        { ...origin, z: -7 / 4 },
        tolerance,
      ) &&
      vclose(
        reversed.value.rate(-1 / 8)[2]!,
        { ...origin, z: -Math.PI },
        tolerance,
      ) &&
      still.success &&
      nclose(still.value.stretch(3)[1]!, 3 / 4, tolerance) &&
      vclose(still.value.rate(3)[2]!, origin, tolerance),
  );

  const negativeDuty = wave({ ...props, duty: -Number.EPSILON });
  const overflow = wave({ ...props, links: [8e307, 8e307] });
  const collapsed = wave({
    ...props,
    links: [1, Number.EPSILON],
    strain: 3 / 4,
  });
  TestValidator.predicate(
    "an invalid duty or a nonrepresentable position or rate refuses in preparation",
    !negativeDuty.success &&
      negativeDuty.type === "amplitude" &&
      negativeDuty.axis === "duty" &&
      negativeDuty.value === -Number.EPSILON &&
      negativeDuty.feasible?.minimum === 0 &&
      !overflow.success &&
      overflow.type === "amplitude" &&
      overflow.axis === "strain" &&
      !collapsed.success &&
      collapsed.type === "amplitude" &&
      collapsed.axis === "strain",
  );
}
