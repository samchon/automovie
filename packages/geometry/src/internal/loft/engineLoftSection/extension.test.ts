import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { extension } from "./extension";
import type {
  IAutoMovieLoftSectionConnectSpanMixed,
} from "../../../geometry/loft/IAutoMovieLoftSectionConnectSpanMixed";

describe("extension", () => {
  const span = (basis: unknown): IAutoMovieLoftSectionConnectSpanMixed => ({ basis }) as unknown as IAutoMovieLoftSectionConnectSpanMixed;

  test("refuses a mixed span without a basis endpoint", () => {
    assert.throws(() => extension(span({ kind: "view" }), 7, 2), /The mixed extension has no actual basis endpoint2\./);
    assert.throws(
      () => extension(span({ kind: "endpoint", field: { kind: "native", inputs: {} }, binding: { station: 4 } }), 7, 2),
      /The mixed extension has no actual basis endpoint2\./,
    );
  });
});
