import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieFilmPresentation } from "../../services/AutoMovieFilmPresentation";

test("names the film frames a playback left out, follows rate changes/restoration and guards invalid inputs", (): void => {
  const frames = [0, 1, 3, 8, 2, 3].map((index: number) => ({ mediaTime: index / 24 }));
  assert.deepEqual(AutoMovieFilmPresentation.gaps(frames, 24), [
    { from: 3 / 24, to: 8 / 24, frames: 4 },
  ]);
  // Lowering the rate to 8 fps collapses the same 5/24 s jump below > 2 frames; restoring 24 fps restores the gap.
  assert.deepEqual(AutoMovieFilmPresentation.gaps(frames, 8), []);
  assert.deepEqual(AutoMovieFilmPresentation.gaps(frames, 24), [
    { from: 3 / 24, to: 8 / 24, frames: 4 },
  ]);
  for (const invalidRate of [0, -24, Number.NaN, Number.POSITIVE_INFINITY])
    assert.deepEqual(AutoMovieFilmPresentation.gaps(frames, invalidRate), []);
  assert.deepEqual(
    AutoMovieFilmPresentation.gaps([{ mediaTime: Number.NaN }, { mediaTime: 1 }], 24),
    [],
  );
});
