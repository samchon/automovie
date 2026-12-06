import {
  AutoMovieEngineMotionChain,
  type IAutoMovieEngineMotionChainWavePeristaltic,
} from "@automovie/engine";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

/**
 * A shortening wave advances a chain while its compressed points stay still.
 *
 * Scenarios:
 * 1. Unequal links integrate the mobile lobe over their material lengths.
 * 2. The head stays fixed on the shortened plateau then advances exactly
 *    one predicted distance per cycle. Link rates agree with position slopes.
 * 3. Reversing the frequency reverses the rates and advance. A stopped
 *    wave and a fully anchored wave hold their positions.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names the spatial integral, contact plateau, signed advance and stationary boundaries.
 * @evidence contracts/development/testing.md#behavioral-verification Reads the public wave's anchored frames, stretch and rates.
 * @evidence contracts/development/testing.md#independent-expectations Half of the mobile lobe has mean one half. The lobe occupies half the cycle, so one period advances four metres times one half strain times one quarter mean extension.
 */
export function test_engine_motion_chain_peristaltic_anchor(): void {
  const course: IAutoMovieEngineMotionChainWavePeristaltic = {
    type: "peristaltic",
    links: [1, 1, 2],
    wavelength: 4,
    frequency: 1,
    strain: 0.5,
    duty: 0.5,
  };
  const wave: typeof AutoMovieEngineMotionChain.wave =
    AutoMovieEngineMotionChain.wave;
  const prepared: ReturnType<typeof wave> = wave(course);
  if (!prepared.success) throw new Error(prepared.fix);
  const { at, rate, stretch, speed, advance } = prepared.value;
  const tolerance: number = 1e-12;
  const initial: number[] = stretch(0);
  TestValidator.predicate(
    "the spans cover one half lobe, pure anchor, and one quarter mean lobe",
    nclose(initial[0]!, 0.75, tolerance) &&
      nclose(initial[1]!, 0.5, tolerance) &&
      nclose(initial[2]!, 0.625, tolerance) &&
      nclose(at(0)[1]!.position.z, -0.75, tolerance) &&
      nclose(at(0)[2]!.position.z, -1.25, tolerance),
  );
  TestValidator.predicate(
    "the head advances one quarter metre before the compressed half period",
    speed === 4 &&
      nclose(advance, 0.5, tolerance) &&
      [0.75, 0.25, 0.5].every(
        (t: number): boolean =>
          nclose(at(t)[0]!.position.z, 0.25, tolerance) && rate(t)[0]!.z === 0,
      ),
  );
  const second: number = 0.31;
  const step: number = 1e-6;
  const oneCycleBefore = at(second - 1);
  const current = at(second);
  const before = at(second - step);
  const after = at(second + step);
  const rates = rate(second);
  TestValidator.predicate(
    "every material point advances by the same period distance and has the exact slope",
    current.every(
      ({ position }, i: number): boolean =>
        nclose(position.z - oneCycleBefore[i]!.position.z, advance, tolerance) &&
        nclose(
          (after[i]!.position.z - before[i]!.position.z) / (2 * step),
          rates[i]!.z,
          1e-8,
        ),
    ),
  );

  const backwards: ReturnType<typeof wave> = wave({ ...course, frequency: -1 });
  const stopped: ReturnType<typeof wave> = wave({ ...course, frequency: 0 });
  const anchored: ReturnType<typeof wave> = wave({ ...course, duty: 1 });
  TestValidator.predicate(
    "reverse time and stationary boundaries remain addressable",
    backwards.success &&
      nclose(backwards.value.advance, -advance, tolerance) &&
      nclose(
        backwards.value.at(-second)[1]!.position.z,
        current[1]!.position.z,
        tolerance,
      ) &&
      nclose(backwards.value.rate(-second)[1]!.z, -rates[1]!.z, tolerance) &&
      stopped.success &&
      stopped.value.advance === 0 &&
      nclose(stopped.value.at(10)[2]!.position.z, -1.25, tolerance) &&
      anchored.success &&
      anchored.value.advance === 0 &&
      anchored.value
        .stretch(10)
        .every((ratio: number): boolean => nclose(ratio, 0.5, tolerance)) &&
      anchored.value.rate(10).every(({ z }): boolean => z === 0),
  );
}
