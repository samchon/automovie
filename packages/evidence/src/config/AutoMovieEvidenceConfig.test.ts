import assert from "node:assert/strict";
import { test } from "node:test";

import { AutoMovieEvidenceConfig } from "../index";

test("refuses a relative production directory at the public entry point", (): void => {
  assert.throws(
    () => AutoMovieEvidenceConfig.create({ location: "films/scene" }),
    /Evidence location must be an absolute project directory/,
  );
});
