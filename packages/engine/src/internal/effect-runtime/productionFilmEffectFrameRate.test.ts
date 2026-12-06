import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineFilmEffectRuntimeError } from "../../effectRuntime/AutoMovieEngineFilmEffectRuntimeError";
import { productionFilmEffectFrameRate } from "./productionFilmEffectFrameRate";

describe("productionFilmEffectFrameRate", () => {
  test("reads an integer rate as an exact rational", () => {
    assert.deepEqual(productionFilmEffectFrameRate(24, "film-effect-input-invalid"), { numerator: 24, denominator: 1 });
    assert.deepEqual(
      productionFilmEffectFrameRate({ numerator: 30000, denominator: 1001 }, "film-effect-input-invalid"),
      { numerator: 30000, denominator: 1001 },
    );
  });

  test("refuses an invalid rate with the caller's code", () => {
    for (const code of ["film-effect-input-invalid", "film-effect-runtime-invalid"] as const)
      assert.throws(
        () => productionFilmEffectFrameRate(0, code),
        (error: unknown) => error instanceof AutoMovieEngineFilmEffectRuntimeError && error.code === code,
      );
  });
});
