import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { create } from "../../curve/engineViewOutline/create";
import { readMissingGeometryRefusal } from "../../test/engine/geometry/readMissingGeometryRefusal";
import { requireGeometryValue } from "../../test/engine/geometry/requireGeometryValue";
import { value } from "./value";
import type { IAutoMovieViewOutline } from "../../../geometry/loft/IAutoMovieViewOutline";

// Two knots make the natural cubic a line: 2 + 0.2 s over [0, 10].
const line: IAutoMovieViewOutline.IOutline = (() => {
  const out: IAutoMovieViewOutline.IResult = create({
    knots: [
      { site: "low", station: 0, value: 2 },
      { site: "high", station: 10, value: 4 },
    ],
  });
  if (!out.success) throw new Error(out.errors.map(({ reason }) => reason).join("\n"));
  return out.value;
})();
// An outline refuses only stations outside its parameter's domain: the same line on an angle parameter over [-1, 11].
const bounded: IAutoMovieViewOutline.IOutline = (() => {
  const out: IAutoMovieViewOutline.IResult = create({
    knots: [
      { site: "low", station: 0, value: 2 },
      { site: "high", station: 10, value: 4 },
    ],
    parameter: { type: "angle", bottom: -1, top: 11 },
  });
  if (!out.success) throw new Error(out.errors.map(({ reason }) => reason).join("\n"));
  return out.value;
})();

describe("value", () => {
  test("reads a line's value, exactly at its knots", () => {
    const unexpected = (): never => assert.fail("unexpected label");
    assert.equal(requireGeometryValue(value(line, 0, unexpected, 0)), 2);
    assert.equal(requireGeometryValue(value(line, 10, unexpected, 0)), 4);
    assert.ok(Math.abs(requireGeometryValue(value(line, 6.5, unexpected, 0)) - 3.3) < 1e-12);
  });

  test("names the outline in a refusal outside its domain", () => {
    assert.match(readMissingGeometryRefusal(value(bounded, -1.5, (q: number): string => `touch ${q}`, 1)), /^touch 1: /);
  });
});
