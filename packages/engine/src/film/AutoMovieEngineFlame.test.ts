import type { IAutoMovieFlameCue } from "@automovie/interface";

import { assert, describe, test } from "../../../../tooling/test-runner/src/support/unit";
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
