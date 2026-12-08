import assert from "node:assert/strict";
import { nclose } from "@automovie/config";
import type { IAutoMovieFog, IAutoMovieStage } from "@automovie/interface";
import { describe, test } from "vitest";
import { AutoMovieEngineScene } from "../../scene/AutoMovieEngineScene";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { resolveStagedFog } from "./resolveStagedFog";

/**
 * Exponential evaluation uses one log, one square root, one quotient and up to
 * four products at unit optical depth.
 */
const FOG_ROUNDING: number = 32 * Number.EPSILON;

describe("resolveStagedFog", (): void => {
  /**
   * One authored fog form determines the canonical squared-depth extinction.
   *
   * Scenarios:
   *
   * 1. A quarter transmission at 16 m yields density sqrt(2 ln 2)/16 and
   *    transmission 1/256 at 32 m. A unit transmission yields zero density.
   * 2. A direct density is borrowed. A second competing fog form is refused.
   * 3. Nonpositive depth, out-of-domain transmission and arithmetic overflow each
   *    identify their own field.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the squared-depth estimate, unchanged direct density, competing inputs and separate field errors.
   * @evidence contracts/development/testing.md#behavioral-verification The test lowers an explicit fog reference and reads its color and density, evaluates transmission at a new depth, checks the direct density identity and verifies all addressed violations.
   * @evidence contracts/development/testing.md#independent-expectations Solving exp(-(density times depth)^2) at 16 metres and 0.25 transmission gives sqrt(2 ln 2)/16. Doubling depth raises transmission to the fourth power, giving 1/256. Unit transmission gives density zero. The invalid references independently violate domain or finite arithmetic.
   */
  test("One authored fog form determines the canonical squared-depth extinction", (): void => {
    const out: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
    const reference: NonNullable<IAutoMovieStage["fogVisibility"]> = {
      cameraDepthM: 16,
      transmittance: 0.25,
      color: { r: 0.25, g: 0.5, b: 0.75, a: null, hex: null },
    };
    const fog: IAutoMovieFog | undefined = resolveStagedFog(
      undefined,
      reference,
      out,
    );
    const clear: IAutoMovieFog | undefined = resolveStagedFog(
      undefined,
      { ...reference, transmittance: 1 },
      out,
    );
    assert.ok(fog !== undefined &&
        clear !== undefined &&
        fog.color === reference.color &&
        nclose(fog.density, Math.sqrt(2 * Math.LN2) / 16, FOG_ROUNDING) &&
        nclose(AutoMovieEngineScene.sceneFogTransmittance(fog, 32), 1 / 256, FOG_ROUNDING) &&
        clear.density === 0 &&
        AutoMovieEngineScene.sceneFogTransmittance(clear, 32) === 1, "the reference defines the expected squared-depth falloff and preserves color");
    assert.ok(resolveStagedFog(fog, undefined, out) === fog, "a supplied density retains its record");
    const invalid: NonNullable<IAutoMovieStage["fogVisibility"]>[] = [
      { ...reference, cameraDepthM: 0 },
      { ...reference, transmittance: 0 },
      { ...reference, transmittance: 1.25 },
      { ...reference, cameraDepthM: Number.MIN_VALUE },
    ];
    assert.ok(resolveStagedFog(fog, reference, out) === undefined &&
        invalid.every(
          (item: (typeof invalid)[number]): boolean =>
            resolveStagedFog(undefined, item, out) === undefined,
        ), "only admitted finite references produce a canonical fog");
    assert.deepEqual(out.items.map(({ kind, path }) => [kind, path]), [
        ["type", "$input.fogVisibility"],
        ["range", "$input.fogVisibility.cameraDepthM"],
        ["range", "$input.fogVisibility.transmittance"],
        ["range", "$input.fogVisibility.transmittance"],
        ["range", "$input.fogVisibility"],
      ], "each invalid reference points to its own field");
  });
});
