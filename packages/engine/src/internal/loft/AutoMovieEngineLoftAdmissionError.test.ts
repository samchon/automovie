import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { AutoMovieEngineLoftAdmissionError } from "./AutoMovieEngineLoftAdmissionError";

describe("AutoMovieEngineLoftAdmissionError", () => {
  test("refuse throws the producer's reason as a named admission error", () => {
    assert.throws(
      () => AutoMovieEngineLoftAdmissionError.refuse("no reach"),
      (error: unknown): boolean =>
        error instanceof AutoMovieEngineLoftAdmissionError &&
        error instanceof Error &&
        error.message === "no reach" &&
        error.name === "AutoMovieLoftAdmissionError",
    );
  });
});
