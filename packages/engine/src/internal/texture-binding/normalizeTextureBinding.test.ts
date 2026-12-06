import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import type { IAutoMovieTextureReference } from "@automovie/interface";

import { normalizeTextureBinding } from "./normalizeTextureBinding";

void test("gives a bare id UV set 0 in the slot's colour space", () => {
  assert.deepEqual(normalizeTextureBinding("bark", "linear"), { asset: "bark", texCoord: 0, colorSpace: "linear" });
});

void test("returns a structured reference itself, even in another colour space", () => {
  const reference: IAutoMovieTextureReference = { asset: "bark", texCoord: 1, colorSpace: "srgb" };
  assert.equal(normalizeTextureBinding(reference, "linear"), reference);
});
