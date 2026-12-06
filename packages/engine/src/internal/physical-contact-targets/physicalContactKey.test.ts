import type { IAutoMovieContactReceipt } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { physicalContactKey } from "./physicalContactKey";

describe("physicalContactKey", () => {
  const side = (body: string, bone: string): IAutoMovieContactReceipt["a"] =>
    ({ body, bone, shape: "s", material: "m" }) as IAutoMovieContactReceipt["a"];

  test("keys equal sides alike", () => {
    assert.equal(
      physicalContactKey({ a: side("hero", "foot"), b: side("floor", "root") }),
      physicalContactKey({ a: side("hero", "foot"), b: side("floor", "root") }),
    );
  });

  test("keeps the side order and tells sides apart", () => {
    assert.notEqual(
      physicalContactKey({ a: side("hero", "foot"), b: side("floor", "root") }),
      physicalContactKey({ a: side("floor", "root"), b: side("hero", "foot") }),
    );
    assert.notEqual(
      physicalContactKey({ a: side("hero", "foot"), b: side("floor", "root") }),
      physicalContactKey({ a: side("hero", "hand"), b: side("floor", "root") }),
    );
  });
});
