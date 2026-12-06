import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineFilmEffectRuntimeError } from "../../effectRuntime/AutoMovieEngineFilmEffectRuntimeError";
import { admitUniqueFilmEffectIds } from "./admitUniqueFilmEffectIds";

describe("admitUniqueFilmEffectIds", () => {
  test("admits distinct ids, and no values at all", () => {
    admitUniqueFilmEffectIds([{ id: "a" }, { id: "b" }], "cue", (value) => value.id);
    admitUniqueFilmEffectIds([], "cue", (value: { id: string }) => value.id);
  });

  test("refuses a repeated id, naming the kind and the id", () => {
    assert.throws(
      () => admitUniqueFilmEffectIds([{ id: "a" }, { id: "b" }, { id: "a" }], "cue", (value) => value.id),
      (error: unknown) =>
        error instanceof AutoMovieEngineFilmEffectRuntimeError &&
        error.code === "film-effect-input-invalid" &&
        error.message.includes('cue id "a"'),
    );
  });
});
