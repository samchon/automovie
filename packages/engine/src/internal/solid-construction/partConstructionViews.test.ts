import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieConstructionSource, IAutoMovieViewPart } from "@automovie/interface";


import { partConstructionViews } from "./partConstructionViews";

describe("partConstructionViews", () => {
  const view = (source: string): IAutoMovieConstructionSource => ({ type: "source", name: "arm", source }) as IAutoMovieConstructionSource;
  const part = (name: string): IAutoMovieViewPart => ({ name }) as IAutoMovieViewPart;

  test("reads the invocation's evaluated part under the source's key", () => {
    const arm: IAutoMovieViewPart = part("arm");
    assert.deepEqual(partConstructionViews(view("key"), new Map([["key", arm]])), { success: true, value: arm });
  });

  test("refuses an empty key", () => {
    assert.deepEqual(partConstructionViews(view(""), new Map()), {
      success: false,
      reason: "an evaluated source needs a nonempty invocation key",
    });
  });

  test("refuses a key the invocation does not hold", () => {
    assert.deepEqual(partConstructionViews(view("key")), { success: false, reason: "evaluated source key is absent from this invocation" });
    assert.deepEqual(partConstructionViews(view("key"), new Map()), { success: false, reason: "evaluated source key is absent from this invocation" });
  });

  test("refuses a part under another name", () => {
    assert.deepEqual(partConstructionViews(view("key"), new Map([["key", part("leg")]])), {
      success: false,
      reason: "evaluated source key does not name arm",
    });
  });
});
