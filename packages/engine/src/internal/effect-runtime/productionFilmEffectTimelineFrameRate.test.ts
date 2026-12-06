import { AutoMovieEngineFilmEffectRuntimeError } from "../../effectRuntime/AutoMovieEngineFilmEffectRuntimeError";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { productionFilmEffectTimelineFrameRate } from "./productionFilmEffectTimelineFrameRate";

describe("productionFilmEffectTimelineFrameRate", () => {
  test("returns the timeline's exact rate", () => {
    assert.deepEqual(productionFilmEffectTimelineFrameRate({ fps: 24 }), { numerator: 24, denominator: 1 });
    assert.deepEqual(
      productionFilmEffectTimelineFrameRate({ fps: 24_000 / 1_001, frameRate: { numerator: 24_000, denominator: 1_001 } }),
      { numerator: 24_000, denominator: 1_001 },
    );
  });

  test("reports an inconsistent rate as invalid film effect input", () => {
    assert.throws(
      () => productionFilmEffectTimelineFrameRate({ fps: 24, frameRate: { numerator: 24_000, denominator: 1_001 } }),
      (error: unknown) =>
        error instanceof AutoMovieEngineFilmEffectRuntimeError &&
        error.code === "film-effect-input-invalid" &&
        /consistent positive exact rational/.test(error.message),
    );
  });
});
