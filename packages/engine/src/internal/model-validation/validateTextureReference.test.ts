import type { IAutoMovieTextureReference, IAutoMovieViolationAppendSink } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { validateTextureReference } from "./validateTextureReference";

function check(over: object, expected: "srgb" | "linear" = "srgb"): [unknown, unknown, unknown][] {
  const items: [unknown, unknown, unknown][] = [];
  const out = { push: (kind: unknown, path: unknown, _: unknown, value: unknown): void => void items.push([kind, path, value]) };
  validateTextureReference({ texture: "t", texCoord: 0, colorSpace: "srgb", ...over } as unknown as IAutoMovieTextureReference, "$r", expected, out as unknown as IAutoMovieViolationAppendSink);
  return items;
}

describe("validateTextureReference", (): void => {
  test("UV set 0 in the slot's colour space is valid, with any non-zero scale", (): void => {
    assert.deepEqual(check({}), []);
    assert.deepEqual(check({ transform: { scale: { x: -2, y: 0.5 } } }), []);
  });

  test("reports another UV set, another colour space and each zero scale axis", (): void => {
    assert.deepEqual(check({ texCoord: 1, colorSpace: "srgb", transform: { scale: { x: 0, y: 0 } } }, "linear"), [
      ["range", "$r.texCoord", 1],
      ["type", "$r.colorSpace", "srgb"],
      ["range", "$r.transform.scale.x", 0],
      ["range", "$r.transform.scale.y", 0],
    ]);
  });
});
