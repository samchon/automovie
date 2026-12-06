import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineFilmEffectRuntimeError } from "../../effectRuntime/AutoMovieEngineFilmEffectRuntimeError";
import { validateProductionFilmEffectIdentity } from "./validateProductionFilmEffectIdentity";

const DIGEST: string = `sha256:${"a".repeat(64)}`;
const NAMES = { production: "production", film: "film" } as const;

describe("validateProductionFilmEffectIdentity", () => {
  test("accepts SHA-256 hex digests for both identities", () => {
    validateProductionFilmEffectIdentity({ ...NAMES, compileFingerprint: DIGEST, editFingerprint: `sha256:${"0123456789abcdef".repeat(4)}` });
  });

  test("refuses an identity that is not a digest", () => {
    for (const identity of [
      { ...NAMES, compileFingerprint: `sha256:${"a".repeat(63)}`, editFingerprint: DIGEST },
      { ...NAMES, compileFingerprint: "a".repeat(64), editFingerprint: DIGEST },
      { ...NAMES, compileFingerprint: DIGEST, editFingerprint: `sha256:${"A".repeat(64)}` },
      { ...NAMES, compileFingerprint: DIGEST, editFingerprint: "edit-v1" },
    ])
      assert.throws(
        () => validateProductionFilmEffectIdentity(identity),
        (error: unknown) => error instanceof AutoMovieEngineFilmEffectRuntimeError && error.code === "film-effect-input-invalid",
      );
  });
});
