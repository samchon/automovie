import type { AutoMovieTextureBinding, IAutoMovieViolationAppendSink } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateTextureBinding } from "./validateTextureBinding";

function check(binding: AutoMovieTextureBinding | null | undefined, expected: "srgb" | "linear"): [unknown, unknown][] {
  const items: [unknown, unknown][] = [];
  const out = { push: (_: unknown, path: unknown, __: unknown, value: unknown): void => void items.push([path, value]) };
  validateTextureBinding(binding, "$t", expected, out as unknown as IAutoMovieViolationAppendSink);
  return items;
}

describe("validateTextureBinding", (): void => {
  test("an absent binding is not checked", (): void => {
    assert.deepEqual(check(null, "srgb"), []);
    assert.deepEqual(check(undefined, "linear"), []);
  });

  test("a bare asset id takes the slot's colour space on UV set 0", (): void => {
    assert.deepEqual(check("oak.png", "linear"), []);
  });

  test("a full reference is checked against the slot", (): void => {
    assert.deepEqual(check({ asset: "oak.png", texCoord: 1, colorSpace: "srgb" } as AutoMovieTextureBinding, "linear"), [
      ["$t.texCoord", 1],
      ["$t.colorSpace", "srgb"],
    ]);
  });
});
