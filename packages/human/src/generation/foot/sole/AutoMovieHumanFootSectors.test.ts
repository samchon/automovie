import { nclose } from "@automovie/config";
import type { AutoMovieVector2Tuple, IAutoMovieHumanFootSectors } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieHumanFootSectors } from "./AutoMovieHumanFootSectors";

const near = (a: AutoMovieVector2Tuple, b: AutoMovieVector2Tuple, eps: number): boolean =>
  nclose(a[0], b[0], eps) && nclose(a[1], b[1], eps);

/** A closed ring of three pieces: a diagonal of length 5, an L of 6 + 8 and an L of 10 + 5. */
function ring(miss?: IAutoMovieHumanFootSectors.JoinMiss): IAutoMovieHumanFootSectors.ISectors {
  return AutoMovieHumanFootSectors.join(
    [
      AutoMovieHumanFootSectors.piece([[0, 0], [3, 4]]),
      AutoMovieHumanFootSectors.piece([[3, 4], [3, 10], [-5, 10]]),
      AutoMovieHumanFootSectors.piece([[-5, 10], [-5, 0], [0, 0]]),
    ],
    [4, 8, 4],
    miss,
  );
}

/**
 * A section ring of pieces, each owning a fixed run of the ring's phases.
 *
 * Scenarios:
 *
 * 1. A piece measures its arclength, and each piece starts at its share's
 *    phase with its first point.
 * 2. Within its run a piece is read by arclength, and phases wrap by a turn.
 * 3. A cleft's across coordinate is found at the phase whose point has it,
 *    and a cleft outside the listed pieces is told and answers the nearest
 *    point.
 */
describe("AutoMovieHumanFootSectors", (): void => {
  test("starts each piece at its share's phase", (): void => {
    assert.deepEqual(AutoMovieHumanFootSectors.piece([[3, 4], [3, 10], [-5, 10]]).lengths, [0, 6, 14]);
    const sectors = ring();
    const firsts: AutoMovieVector2Tuple[] = [[0, 0], [3, 4], [-5, 10]];
    [0, Math.PI / 2, (3 * Math.PI) / 2].forEach((phase: number, i: number): void => {
      assert.ok(nclose(sectors.start(i), phase, 1e-12));
      assert.ok(near(sectors.at(sectors.start(i)), firsts[i]!, 1e-12));
    });
  });

  test("reads each run by arclength and wraps by a turn", (): void => {
    const sectors = ring();
    // Half of the L's 14 mm is 1 mm past its corner.
    assert.ok(near(sectors.at(Math.PI), [2, 10], 1e-12));
    // A quarter of the second L's 15 mm is 3.75 mm down its first leg.
    assert.ok(near(sectors.at((13 * Math.PI) / 8), [-5, 6.25], 1e-12));
    for (const t of [0.3, Math.PI, 5.9]) {
      assert.ok(near(sectors.at(t + 2 * Math.PI), sectors.at(t), 1e-9));
      assert.ok(near(sectors.at(t - 2 * Math.PI), sectors.at(t), 1e-9));
    }
  });

  test("finds a cleft by its across coordinate and tells a miss", (): void => {
    const told: string[] = [];
    const sectors = ring((message: string): void => void told.push(message));
    const phase: number = sectors.find(0, [1]);
    assert.ok(near(sectors.at(phase), [0, 10], 1e-12));
    assert.deepEqual(told, []);
    assert.ok(nclose(sectors.find(9, [1]), Math.PI / 2, 1e-12));
    assert.equal(told.length, 1);
    assert.match(told[0]!, /6\.00 mm outside/u);
  });
});
