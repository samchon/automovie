import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { extend } from "../engineLoftSectionBasis/extend";
import { extension } from "./extension";
import type {
  IAutoMovieLoftSectionConnectSpanMixed,
} from "../../../geometry/loft/IAutoMovieLoftSectionConnectSpanMixed";

describe("extension", () => {
  // An order-1 basis endpoint bound at station 4.
  const rows: [number[], number[], number[]] = [
    [2, 0],
    [0.5, 0],
    [0.1, 0],
  ];
  const span = (basis: unknown): IAutoMovieLoftSectionConnectSpanMixed => ({ basis }) as unknown as IAutoMovieLoftSectionConnectSpanMixed;
  const endpoint = { kind: "endpoint", field: { kind: "basis", order: 1, rows }, binding: { station: 4 } };

  test("extends the basis endpoint's rows by the distance from its binding", () => {
    assert.deepEqual(extension(span(endpoint), 7, 2), extend(rows, 1, 3, 2));
    assert.deepEqual(extension(span(endpoint), 1, 0), extend(rows, 1, -3, 0));
  });

  test("refuses a mixed span without a basis endpoint", () => {
    assert.throws(() => extension(span({ kind: "view" }), 7, 2), /The mixed extension has no actual basis endpoint2\./);
    assert.throws(
      () => extension(span({ ...endpoint, field: { kind: "native", inputs: {} } }), 7, 2),
      /The mixed extension has no actual basis endpoint2\./,
    );
  });
});
