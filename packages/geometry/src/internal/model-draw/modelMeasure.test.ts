import type { IAutoMovieModelDraw } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { drawModel } from "./drawModel";

test("perimeter at elliptic parameter one half recovers both radii and a signed projection", (): void => {
  const input: IAutoMovieModelDraw = {
    family: "section",
    units: { girth: "m", x: "", z: "", a: "m", b: "m", diagonal: "m", projected: "m", angle: "degrees" },
    fixed: { girth: 4 * 1.3506438810476755, x: 1, z: Math.SQRT1_2, angle: 120 },
    laws: {
      a: { type: "ellipse-radius", girth: "girth", across: "x", along: "z", axis: "across" },
      b: { type: "ellipse-radius", girth: "girth", across: "x", along: "z", axis: "along" },
      diagonal: { type: "distance", offsets: ["a", "b"] },
      projected: { type: "projection", length: "a", angle: "angle" },
    },
  };
  const result: ReturnType<typeof drawModel> = drawModel(input);
  assert.ok(result.success);
  const { a, b, diagonal, projected } = result.value.dimensions;
  assert.ok(Math.abs(a! - 1) <= 2e-15 && Math.abs(b! - Math.SQRT1_2) <= 2e-15);
  assert.ok(Math.abs(diagonal! - Math.sqrt(1.5)) <= 3e-15 && Math.abs(projected! + 0.5) <= 2e-15);
  assert.ok(!drawModel({ ...input, fixed: { ...input.fixed, x: 0 } }).success);
  assert.ok(!drawModel({ ...input, units: { ...input.units, z: "m" } }).success);
});
