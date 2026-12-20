import assert from "node:assert/strict";
import type { IAutoMovieIntent } from "@automovie/interface";
import { test } from "vitest";

import { AutoMovieCoreScheduleCut } from "./AutoMovieCoreScheduleCut";

test("a saved cut admits only a canonical tagged variant", (): void => {
  const canonical: IAutoMovieIntent.IUntil = {
    type: "share",
    ratio: 0.2,
  };
  assert.ok(AutoMovieCoreScheduleCut.normalize(canonical) === canonical, "the saved-cut reader keeps a canonical variant");
  assert.throws((): unknown => AutoMovieCoreScheduleCut.normalize({ ratio: 0.25 }), "the saved-cut reader rejects an untagged share");
  assert.throws((): unknown =>
      AutoMovieCoreScheduleCut.normalize({ of: "k", event: "impact" }), "the saved-cut reader rejects an untagged anchored event");
  assert.throws((): unknown =>
      AutoMovieCoreScheduleCut.normalize({
        type: "share",
        ratio: 0.25,
        event: "chamber",
      }), "the saved-cut reader rejects wrong tagged fields");
  assert.throws((): unknown =>
      AutoMovieCoreScheduleCut.normalize({ type: "mystery", ratio: 0.25 }), "the saved-cut reader rejects an unknown tag");
});
