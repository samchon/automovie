import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieFilmPresentation } from "../../services/AutoMovieFilmPresentation";

test("names the film frames a playback left out, and no step of one or two frames or back", (): void => {
  const frames = [0, 1, 3, 8, 2, 3].map((index: number) => ({ mediaTime: index / 24 }));
  assert.deepEqual(AutoMovieFilmPresentation.gaps(frames, 24), [
    { from: 3 / 24, to: 8 / 24, frames: 4 },
  ]);
});
