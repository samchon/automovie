import { AutoMovieEngineLoftAdmissionError } from "@automovie/engine";

import { assert, test } from "../../../../tooling/test-runner/src/support/unit";

test("AutoMovieEngineLoftAdmissionError.refuse throws its reason as an admission error", () => {
  assert.throws(
    () => AutoMovieEngineLoftAdmissionError.refuse("no reach"),
    (error: unknown): boolean =>
      error instanceof AutoMovieEngineLoftAdmissionError && error.message === "no reach",
  );
});
