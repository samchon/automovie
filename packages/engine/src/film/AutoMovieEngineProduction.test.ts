import {
  throwsError,
} from "../../../../tooling/test-runner/src/support/throwsError";
import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineProduction } from "../index";

describe("AutoMovieEngineProduction", (): void => {
  test("canonicalProductionFrameRate is the exact rational identity of a frame rate", (): void => {
    assert.deepEqual(
      [
        AutoMovieEngineProduction.canonicalProductionFrameRate(24),
        AutoMovieEngineProduction.canonicalProductionFrameRate({
          numerator: 48,
          denominator: 2,
        }),
        AutoMovieEngineProduction.canonicalProductionFrameRate({
          numerator: 30000,
          denominator: 1001,
        }),
      ],
      [
        { numerator: 24, denominator: 1 },
        { numerator: 24, denominator: 1 },
        { numerator: 30000, denominator: 1001 },
      ],
      "each rate's reduced identity",
    );
    assert.equal(
      throwsError(
        () => AutoMovieEngineProduction.canonicalProductionFrameRate(0),
        "positive integer",
      ) &&
        throwsError(
          () =>
            AutoMovieEngineProduction.canonicalProductionFrameRate({
              numerator: 24,
              denominator: 0,
            }),
          "positive integer terms",
        ),
      true,
      "nonpositive rates are refused",
    );
  });

  test("productionFrameBoundaryToGridTick puts a frame boundary on a destination clock exactly", (): void => {
    const ntsc = { numerator: 30000, denominator: 1001 };
    const two = { numerator: 2, denominator: 1 };
    assert.deepEqual(
      [
        AutoMovieEngineProduction.productionFrameBoundaryToGridTick({
          frame: 1,
          frameRate: ntsc,
          ticksPerSecond: 48000,
          rounding: "floor",
        }),
        AutoMovieEngineProduction.productionFrameBoundaryToGridTick({
          frame: 1,
          frameRate: ntsc,
          ticksPerSecond: 48000,
          rounding: "ceiling",
        }),
        AutoMovieEngineProduction.productionFrameBoundaryToGridTick({
          frame: 1,
          frameRate: ntsc,
          ticksPerSecond: 48000,
          rounding: "nearest",
        }),
        AutoMovieEngineProduction.productionFrameBoundaryToGridTick({
          frame: 1,
          frameRate: two,
          ticksPerSecond: 3,
          rounding: "nearest",
        }),
        AutoMovieEngineProduction.productionFrameBoundaryToGridTick({
          frame: 1,
          frameRate: two,
          ticksPerSecond: 3,
          rounding: "floor",
        }),
        AutoMovieEngineProduction.productionFrameBoundaryToGridTick({
          frame: 0,
          frameRate: ntsc,
          ticksPerSecond: 48000,
          rounding: "ceiling",
        }),
      ],
      [1601, 1602, 1602, 2, 1, 0],
      "each boundary's tick",
    );
    assert.equal(
      throwsError(
        () =>
          AutoMovieEngineProduction.productionFrameBoundaryToGridTick({
            frame: -1,
            frameRate: two,
            ticksPerSecond: 3,
            rounding: "floor",
          }),
        "nonnegative",
      ) &&
        throwsError(
          () =>
            AutoMovieEngineProduction.productionFrameBoundaryToGridTick({
              frame: 1,
              frameRate: two,
              ticksPerSecond: 0,
              rounding: "floor",
            }),
          "positive safe integer",
        ),
      true,
      "a negative frame and a zero clock are refused",
    );
  });

  test("resolves exact film rates and rejects inconsistent declarations", (): void => {
    const ntsc = { numerator: 30000, denominator: 1001 };
    assert.deepEqual(
      [
        AutoMovieEngineProduction.resolveProductionFrameRate({ fps: 24 }),
        AutoMovieEngineProduction.resolveProductionFrameRate({
          fps: 30,
          frameRate: { numerator: 60, denominator: 2 },
        }),
        AutoMovieEngineProduction.resolveProductionFrameRate({
          fps: 30000 / 1001,
          frameRate: ntsc,
        }),
      ],
      [{ numerator: 24, denominator: 1 }, { numerator: 30, denominator: 1 }, ntsc],
      "the exact rate of each production",
    );
    assert.equal(
      throwsError(
        () =>
          AutoMovieEngineProduction.resolveProductionFrameRate({
            fps: 29.97,
            frameRate: ntsc,
          }),
        "does not equal",
      ),
      true,
      "a rational rate disagreeing with fps is refused",
    );
  });
});
