import type { AutoMovieCompilerSide, IAutoMovieStagedMotion } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { carryMotion } from "../test/carryMotion";
import type { IPlayback } from "./IPlayback";
import type { IPlayedMoment } from "./IPlayedMoment";
import { playMoment } from "./playMoment";
import { prepareStagedMotion } from "./prepareStagedMotion";

test("a selected body needs only the holders on its side of a cut", (): void => {
  const motion: IAutoMovieStagedMotion = carryMotion(2);
  const full: IPlayback = prepareStagedMotion(motion, [true, true, true, true]);
  const one: IPlayback = prepareStagedMotion(motion, [false, false, false, true]);
  const two: IPlayback = prepareStagedMotion(motion, [false, true, false, true]);
  assert.deepEqual(one.begins, full.begins);
  assert.deepEqual(two.begins, full.begins);
  // Body 3 stays on 2. Only between 1 and 2 seconds does 2 ride on 1, which rides on 0.
  const cuts: readonly (readonly [number, AutoMovieCompilerSide, boolean])[] = [
    [2, "right", false], [1, "left", false], [2, "left", true], [1, "right", true],
  ];
  for (const [second, side, held] of cuts) {
    const all: IPlayedMoment = playMoment(full, second, side, true);
    const picked: IPlayedMoment = playMoment(one, second, side, true);
    const both: IPlayedMoment = playMoment(two, second, side, true);
    assert.deepEqual([...all.bodies.keys()], [0, 1, 2, 3]);
    assert.deepEqual([...picked.bodies.keys()], held ? [0, 1, 2, 3] : [2, 3]);
    assert.deepEqual(picked.section.relations, all.section.relations);
    assert.deepEqual(picked.bodies.get(3), all.bodies.get(3));
    assert.deepEqual(both, all);
  }
});
