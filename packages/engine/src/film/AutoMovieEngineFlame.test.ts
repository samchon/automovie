import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieFlameCue } from "@automovie/interface";

import { AutoMovieEngineFlame } from "../index";

describe("AutoMovieEngineFlame", (): void => {
  test("the bound intensity grid merges the exact envelope edges and its fixed clock", (): void => {
    const cue: Pick<IAutoMovieFlameCue, "id" | "seed" | "size"> = {
      id: "lamp",
      seed: 7,
      size: { kind: "ember", radius: 0.125 },
    };
    const duration: number = 0.0125;
    const start: number = 1 / 480;
    const end: number = 3 / 480;
    const switched: ReturnType<typeof AutoMovieEngineFlame.compileAutoMovieFlameFlicker> =
      AutoMovieEngineFlame.compileAutoMovieFlameFlicker(
        { ...cue, on: { start, end } },
        duration,
      );
    assert.deepEqual(
      switched.times,
      [0, start, end, 1 / 120, duration],
      "clock includes the exact arbitrary boundaries",
    );
    assert.deepEqual(
      switched.inside,
      [
      false,
      true,
      false,
      false,
      false,
    ],
      "the closing edge is excluded",
    );
    assert.equal(
      switched.mean === switched.areas[1] && switched.mean > 0,
      true,
      "one contained area determines the exact mean",
    );
    const open: ReturnType<typeof AutoMovieEngineFlame.compileAutoMovieFlameFlicker> =
      AutoMovieEngineFlame.compileAutoMovieFlameFlicker(cue, duration);
    assert.deepEqual(
      open.inside,
      [true, true, true],
      "every sample counts when no interval is authored",
    );
    assert.equal(
      open.times[2] === duration &&
        open.mean === (open.areas[0]! + open.areas[1]! + open.areas[2]!) / 3,
      true,
      "tail is sampled and all three areas contribute",
    );
  });

  test("flame readings are determined by their authored size, seed and time", (): void => {
    const correlationRoundoff: number = 8 * Number.EPSILON;
    assert.equal(
      Math.abs(AutoMovieEngineFlame.heskestadFlameHeight(32, 0.5) - 0.43) <= correlationRoundoff &&
        Math.abs(AutoMovieEngineFlame.heskestadFlameHeight(1, 0.5) + 0.275) <= correlationRoundoff,
      true,
      "Heskestad signed height follows the correlation",
    );
    assert.equal(
      AutoMovieEngineFlame.puffingFrequency(0.25) === 3,
      true,
      "the quarter-metre bed's frequency",
    );

    const cue: Pick<IAutoMovieFlameCue, "id" | "seed" | "size"> = {
      id: "lamp",
      seed: 7,
      size: { kind: "small", height: 0.125, radius: 0.03125 },
    };
    const sampled: ReturnType<typeof AutoMovieEngineFlame.sampleAutoMovieFlame> = AutoMovieEngineFlame.sampleAutoMovieFlame(
      cue,
      1.375,
    );
    const heights: number[] = sampled.mesh.positions.filter(
      (_value: number, i: number) => i % 3 === 1,
    );
    assert.equal(
      Math.min(...heights) === 0 &&
        Math.max(...heights) === 0.125 &&
        sampled.area > 0,
      true,
      "sway leaves the vertical envelope fixed",
    );
    AutoMovieEngineFlame.sampleAutoMovieFlame(cue, 2);
    AutoMovieEngineFlame.sampleAutoMovieFlame(cue, 0);
    assert.deepEqual(
      AutoMovieEngineFlame.sampleAutoMovieFlame(cue, 1.375),
      sampled,
      "backward and forward seeks give the same seeded mesh and area",
    );

    const color: ReturnType<typeof AutoMovieEngineFlame.blackbodyAutoMovieColor> =
      AutoMovieEngineFlame.blackbodyAutoMovieColor(1900);
    assert.equal(
      color.r > color.g && color.g > color.b,
      true,
      "warm source orders the primary channels",
    );
  });
});

describe("AutoMovieEngineFlame.prepareSampleAutoMovieFlame", (): void => {
  /**
   * Flame preparation keeps the original size and seed over arbitrary reads.
   *
   * Scenarios:
   *
   * 1. A small flame, an open fire and an ember produce the same area, positions,
   *    normals and indices as independently requested single-time samples.
   * 2. Editing the authored size after preparation leaves its original vertical
   *    envelope. Editing an earlier mesh does not affect a subsequent seek.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Covers the three size laws, nonsequential sampling, frozen inputs and fresh mesh ownership.
   * @evidence contracts/development/testing.md#behavioral-verification Calls both public readers at the same seconds, changes source height and edits a returned mesh, then checks later readings.
   * @evidence contracts/development/testing.md#independent-expectations A small flame occupies the interval from zero to its authored height, and the first meridian sample lies on its axis. Comparing against individual reads checks mesh topology and the sampled coordinates for every flame variant.
   */
  test("flame preparation keeps the original size and seed over arbitrary reads", (): void => {
    const tolerance: number = 8 * Number.EPSILON;
    const sizes: IAutoMovieFlameCue["size"][] = [
      { kind: "small", height: 0.125, radius: 0.03125 },
      { kind: "open", heatRelease: 32, diameter: 0.5 },
      { kind: "ember", radius: 0.015625 },
    ];
    function sameCoordinates(a: number[], b: number[]): boolean {
      return (
        a.length === b.length &&
        a.every((value: number, index: number): boolean =>
          nclose(value, b[index]!, tolerance),
        )
      );
    }
    for (const size of sizes) {
      const cue: Pick<IAutoMovieFlameCue, "id" | "seed" | "size"> = {
        id: size.kind,
        seed: 7,
        size,
      };
      const sample: ReturnType<typeof AutoMovieEngineFlame.prepareSampleAutoMovieFlame> =
        AutoMovieEngineFlame.prepareSampleAutoMovieFlame(cue);
      for (const seconds of [0.75, 1.375, 0, 0.75]) {
        const actual: AutoMovieEngineFlame.ISampleAutoMovieFlameResult =
          sample(seconds);
        const expected: AutoMovieEngineFlame.ISampleAutoMovieFlameResult =
          AutoMovieEngineFlame.sampleAutoMovieFlame(cue, seconds);
        assert.ok(nclose(actual.area, expected.area, tolerance) &&
            sameCoordinates(actual.mesh.positions, expected.mesh.positions) &&
            sameCoordinates(actual.mesh.normals ?? [], expected.mesh.normals ?? []), `${size.kind} at ${seconds} has the same mesh and area`);
        assert.deepEqual(actual.mesh.indices, expected.mesh.indices, `${size.kind} at ${seconds} has the same index order`);
      }
    }

    const size: IAutoMovieFlameCue.ISizeSmall = {
      kind: "small",
      height: 0.125,
      radius: 0.03125,
    };
    const sample: ReturnType<typeof AutoMovieEngineFlame.prepareSampleAutoMovieFlame> =
      AutoMovieEngineFlame.prepareSampleAutoMovieFlame({ seed: 7, size });
    const initial: AutoMovieEngineFlame.ISampleAutoMovieFlameResult = sample(
      0.75,
    );
    initial.mesh.positions[0] = 2;
    size.height = 0.25;
    const positions: number[] = sample(0.75).mesh.positions;
    const heights: number[] = positions.filter(
      (_value: number, index: number): boolean => index % 3 === 1,
    );
    assert.ok(nclose(positions[0]!, 0, tolerance) &&
        Math.min(...heights) === 0 &&
        Math.max(...heights) === 0.125, "the prepared vertical envelope and mesh ownership follow the original input");
  });
});
