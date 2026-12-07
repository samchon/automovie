import { nclose, qclose, vclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";

import {
  AutoMovieEngineMotionChain,
  type IAutoMovieEngineMotionChainWavePeristaltic,
} from "../index";

describe("AutoMovieEngineMotionChain.wave", (): void => {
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
  test("a shortening wave advances a chain while its compressed points stay still", (): void => {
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
    assert.ok(nclose(initial[0]!, 0.75, tolerance) &&
        nclose(initial[1]!, 0.5, tolerance) &&
        nclose(initial[2]!, 0.625, tolerance) &&
        nclose(at(0)[1]!.position.z, -0.75, tolerance) &&
        nclose(at(0)[2]!.position.z, -1.25, tolerance), "the spans cover one half lobe, pure anchor, and one quarter mean lobe");
    assert.ok(speed === 4 &&
        nclose(advance, 0.5, tolerance) &&
        [0.75, 0.25, 0.5].every(
          (t: number): boolean =>
            nclose(at(t)[0]!.position.z, 0.25, tolerance) && rate(t)[0]!.z === 0,
        ), "the head advances one quarter metre before the compressed half period");
    const second: number = 0.31;
    const step: number = 1e-6;
    const oneCycleBefore = at(second - 1);
    const current = at(second);
    const before = at(second - step);
    const after = at(second + step);
    const rates = rate(second);
    assert.ok(current.every(
        ({ position }, i: number): boolean =>
          nclose(position.z - oneCycleBefore[i]!.position.z, advance, tolerance) &&
          nclose(
            (after[i]!.position.z - before[i]!.position.z) / (2 * step),
            rates[i]!.z,
            1e-8,
          ),
      ), "every material point advances by the same period distance and has the exact slope");

    const backwards: ReturnType<typeof wave> = wave({ ...course, frequency: -1 });
    const stopped: ReturnType<typeof wave> = wave({ ...course, frequency: 0 });
    const anchored: ReturnType<typeof wave> = wave({ ...course, duty: 1 });
    assert.ok(backwards.success &&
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
        anchored.value.rate(10).every(({ z }): boolean => z === 0), "reverse time and stationary boundaries remain addressable");
  });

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
  test("pins the axial wave and its anchoring boundary", (): void => {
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
    assert.ok(preview.speed === 8 &&
        preview.advance === 0 &&
        initial.length === 3 &&
        nclose(initial[0]!, 1, tolerance) &&
        nclose(initial[1]!, 3 / 4, tolerance) &&
        nclose(initial[2]!, (3 - Math.SQRT1_2) / 4, tolerance) &&
        nclose(preview.stretch(1 / 4)[0]!, 1 / 2, tolerance), "phase speed and midpoint ratios include the unequal final link");
    assert.ok(vclose(frame[0]!.position, origin, tolerance) &&
        vclose(frame[1]!.position, { ...origin, z: -3 / 4 }, tolerance) &&
        vclose(frame[2]!.position, { ...origin, z: -7 / 4 }, tolerance) &&
        frame.every((link) =>
          qclose(link.rotation, { ...origin, w: 1 }, tolerance),
        ) &&
        vclose(rate[0]!, origin, tolerance) &&
        vclose(rate[1]!, { ...origin, z: Math.PI }, tolerance) &&
        vclose(rate[2]!, { ...origin, z: Math.PI }, tolerance), "frames stay axial and leading rates sum only earlier links");

    frame[2]!.position.z = 100;
    rate[2]!.z = 100;
    initial[0] = 100;
    preview.at(1 / 4);
    const reversed = wave({ ...props, frequency: -2 });
    const still = wave({ ...props, frequency: 0 });
    assert.ok(vclose(preview.at(5 / 8)[2]!.position, { ...origin, z: -7 / 4 }, tolerance) &&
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
        vclose(still.value.rate(3)[2]!, origin, tolerance), "absolute seconds, reverse phase and returned copies preserve replay");

    const negativeDuty = wave({ ...props, duty: -Number.EPSILON });
    const overflow = wave({ ...props, links: [8e307, 8e307] });
    const collapsed = wave({
      ...props,
      links: [1, Number.EPSILON],
      strain: 3 / 4,
    });
    assert.ok(!negativeDuty.success &&
        negativeDuty.type === "amplitude" &&
        negativeDuty.axis === "duty" &&
        negativeDuty.value === -Number.EPSILON &&
        negativeDuty.feasible?.minimum === 0 &&
        !overflow.success &&
        overflow.type === "amplitude" &&
        overflow.axis === "strain" &&
        !collapsed.success &&
        collapsed.type === "amplitude" &&
        collapsed.axis === "strain", "an invalid duty or a nonrepresentable position or rate refuses in preparation");
  });
});
