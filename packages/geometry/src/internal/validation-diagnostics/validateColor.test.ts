import { AutoMovieGeometryViolationCollector } from "../../validation/AutoMovieGeometryViolationCollector";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieColor } from "@automovie/interface";

import { validateColor } from "./validateColor";

function findings(color: IAutoMovieColor): [string, string][] {
  const out = new AutoMovieGeometryViolationCollector();
  validateColor(color, "$c", out);
  return out.items.map(({ kind, path }): [string, string] => [kind, path]);
}

describe("validateColor", (): void => {
  test("in-range channels with no label, and white labelled in either case, pass", (): void => {
    assert.deepEqual(findings({ r: 0.5, g: 0.5, b: 0.5, a: null, hex: null }), []);
    assert.deepEqual(findings({ r: 1, g: 1, b: 1, a: 1, hex: "#FFFFFF" }), []);
    assert.deepEqual(findings({ r: 0, g: 0, b: 0, a: 0, hex: "#000000" }), []);
  });

  test("reports each out-of-range channel and alpha in RGB, alpha order", (): void => {
    assert.deepEqual(findings({ r: 1.5, g: -0.1, b: 0, a: 2, hex: null }), [
      ["range", "$c.r"],
      ["range", "$c.g"],
      ["range", "$c.a"],
    ]);
  });

  test("a malformed label is a type finding", (): void => {
    assert.deepEqual(findings({ r: 1, g: 0, b: 0, a: null, hex: "red" }), [["type", "$c.hex"]]);
    assert.deepEqual(findings({ r: 1, g: 0, b: 0, a: null, hex: "#ff00" }), [["type", "$c.hex"]]);
  });

  test("a well-formed label must encode the channels", (): void => {
    const out = new AutoMovieGeometryViolationCollector();
    validateColor({ r: 1, g: 1, b: 1, a: null, hex: "#000000" }, "$c", out);
    assert.deepEqual(
      out.items.map(({ expected }) => expected),
      ['hex must match the linear RGB channels encoded as #ffffff, but was "#000000"'],
    );
  });

  test("out-of-range channels skip only the label comparison", (): void => {
    assert.deepEqual(findings({ r: 2, g: 1, b: 1, a: null, hex: "#000000" }), [["range", "$c.r"]]);
    assert.deepEqual(findings({ r: 2, g: 1, b: 1, a: null, hex: "nope" }), [
      ["range", "$c.r"],
      ["type", "$c.hex"],
    ]);
  });

  test("alpha does not enter the label", (): void => {
    assert.deepEqual(findings({ r: 1, g: 1, b: 1, a: 0.25, hex: "#ffffff" }), []);
  });
});
