import { AutoMovieEngineFlame } from "@automovie/engine";
import type { IAutoMovieFlameCue } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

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
export function test_engine_film_prepare_auto_movie_flame(): void {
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
      TestValidator.predicate(
        `${size.kind} at ${seconds} has the same mesh and area`,
        nclose(actual.area, expected.area, tolerance) &&
          sameCoordinates(actual.mesh.positions, expected.mesh.positions) &&
          sameCoordinates(actual.mesh.normals ?? [], expected.mesh.normals ?? []),
      );
      TestValidator.equals(
        `${size.kind} at ${seconds} has the same index order`,
        actual.mesh.indices,
        expected.mesh.indices,
      );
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
  TestValidator.predicate(
    "the prepared vertical envelope and mesh ownership follow the original input",
    nclose(positions[0]!, 0, tolerance) &&
      Math.min(...heights) === 0 &&
      Math.max(...heights) === 0.125,
  );
}
