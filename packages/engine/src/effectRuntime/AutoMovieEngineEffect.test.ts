import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieEngineEffect } from "../index";

test("estimateProductionFilmFrame is round(seconds * numerator / denominator) floored at 0", (): void => {
  const film: { numerator: number; denominator: number } = {
    numerator: 24,
    denominator: 1,
  };
  assert.deepEqual(
    AutoMovieEngineEffect.estimateProductionFilmFrame(1.5, film, Math.round),
    36,
    "1.5 s at 24 fps",
  );
  const ntsc: { numerator: number; denominator: number } = {
    numerator: 30,
    denominator: 1001,
  };
  assert.deepEqual(
    [
      AutoMovieEngineEffect.estimateProductionFilmFrame(0.51, ntsc, Math.floor),
      AutoMovieEngineEffect.estimateProductionFilmFrame(0.51, ntsc, Math.ceil),
    ],
    [0, 1],
    "the rounding is the caller's",
  );
  assert.deepEqual(
    AutoMovieEngineEffect.estimateProductionFilmFrame(-3, film, Math.floor),
    0,
    "a negative time floors at 0",
  );
  assert.deepEqual(
    AutoMovieEngineEffect.estimateProductionFilmFrame(
      Number.MAX_SAFE_INTEGER,
      film,
      Math.floor,
    ),
    null,
    "past the safe range",
  );
});
