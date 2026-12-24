import { nclose } from "@automovie/config";
import type { IAutoMovieModelDraw } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { drawModel } from "./drawModel";

test("the path and its opening share one perimeter inversion per active draw", (): void => {
  let reads: number = 0;
  function measure(breadth: number, perimeter: number, preset: boolean = false): Readonly<Partial<Record<string, number>>> {
    reads = 0;
    const result = drawModel({
      family: "loop",
      units: { breadth: "m", perimeter: "m", x: "m", y: "m", opening: "m", tip: "m" },
      fixed: { breadth, perimeter },
      choices: { shape: { value: preset ? "preset" : "measured", options: {
        preset: { figures: { y: 1 } }, measured: {},
      } } },
      laws: {
        x: { operator: "/", left: { dimension: "breadth" }, right: 2 },
        y: { type: "ellipse-complement", x: "x", get perimeter(): string { ++reads; return "perimeter"; } },
        opening: { operator: "-", left: { operator: "*", left: 2, right: { dimension: "y" } }, right: 0.25 },
        tip: { operator: "+", left: { dimension: "y" }, right: 0.125 },
      },
    });
    assert.ok(result.success);
    // finiteInputs visits every field once, then only the active law reads its input.
    assert.equal(reads, preset ? 1 : 2);
    return result.value.dimensions;
  }
  // E(1/2) as in the ellipse-radius case below. Swap the long and short axes.
  const perimeter = 4 * 1.3506438810476755;
  const wide = measure(2, perimeter);
  assert.ok(nclose(wide.y!, Math.SQRT1_2, 2e-15));
  assert.ok(nclose(wide.opening!, Math.SQRT2 - 0.25, 4e-15));
  assert.ok(nclose(wide.tip!, Math.SQRT1_2 + 0.125, 2e-15));
  assert.ok(nclose(measure(Math.SQRT2, perimeter).y!, 1, 2e-15));
  assert.ok(nclose(measure(2, 2 * Math.PI).opening!, 1.75, 0));
  assert.ok(nclose(measure(2, 4, true).tip!, 1.125, 0));
  assert.ok(nclose(wide.y!, Math.SQRT1_2, 2e-15));
});

test("a missing ellipse axis requires metre lengths and a nondegenerate perimeter", (): void => {
  const input: IAutoMovieModelDraw = {
    family: "loop", units: { perimeter: "m", x: "m", y: "m" }, fixed: { x: 1, perimeter: 6 },
    laws: { y: { type: "ellipse-complement", x: "x", perimeter: "perimeter" } },
  };
  for (const change of [
    { fixed: { x: 0, perimeter: 6 } }, { fixed: { x: -1, perimeter: 6 } },
    { fixed: { x: 1, perimeter: 4 } }, { fixed: { x: 1, perimeter: 3 } },
    ...["x", "perimeter", "y"].map((key) => ({ units: { ...input.units, [key]: "kg" as const } })),
  ]) {
    const result = drawModel({ ...input, ...change });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map((item) => item.segments), [["laws", "y"]]);
  }
});

test("a scale cannot depend on a stop that bounds its own input", (): void => {
  const result: ReturnType<typeof drawModel> = drawModel({
    family: "fingerboard", units: { width: "m", area: "m2", scale: "m", stop: "m", length: "m" },
    fixed: { width: 2, length: 1 },
    laws: {
      area: { operator: "*", left: { dimension: "width" }, right: { dimension: "length" } },
      scale: { operator: "/", left: { dimension: "area" }, right: { dimension: "width" } },
      stop: { operator: "*", left: 0.5, right: { dimension: "scale" } },
    },
    limits: { length: { minimum: "stop", maximum: null, unit: "m", source: "fit" } },
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error) => error.segments), [["limits", "length"]]);
});

test("a named incline limit reports its feasible length and rejects an indirect self-bound", (): void => {
  const trial: IAutoMovieModelDraw = {
    family: "pitch", units: { run: "m", angle: "degrees", slope: "m", length: "m" },
    fixed: { run: 1, angle: 60, length: 1 },
    laws: { slope: { operator: "/", left: { dimension: "run" }, right: { function: "cos", of: { dimension: "angle" } } } },
    limits: { length: { minimum: "slope", maximum: null, unit: "m", source: "fit" } },
  };
  const result: ReturnType<typeof drawModel> = drawModel(trial);
  assert.ok(!result.success && result.errors.length === 1);
  assert.deepEqual(result.errors[0]!.segments, ["fixed", "length"]);
  const range = result.errors[0]!.feasible;
  assert.ok(range?.kind === "range" && Math.abs(range.minimum! - 2) < 1e-15);
  assert.ok(drawModel({ ...trial, fixed: { ...trial.fixed, length: range.minimum! } }).success);
  assert.ok(!drawModel({ ...trial, laws: { ...trial.laws,
    run: { operator: "/", left: { dimension: "length" }, right: 2 } },
    fixed: { length: 1, angle: 0 } }).success);
});

test("perimeter at elliptic parameter one half recovers both radii and a signed projection", (): void => {
  const input: IAutoMovieModelDraw = {
    family: "section",
    units: { girth: "m", x: "", z: "", a: "m", b: "m", diagonal: "m", projected: "m", angle: "degrees" },
    fixed: { girth: 4 * 1.3506438810476755, x: 1, z: Math.SQRT1_2, angle: 120 },
    laws: {
      a: { type: "ellipse-radius", girth: "girth", across: "x", along: "z", axis: "across" },
      b: { type: "ellipse-radius", girth: "girth", across: "x", along: "z", axis: "along" },
      diagonal: { type: "distance", offsets: ["a", "b"] },
      projected: { operator: "*", left: { dimension: "a" }, right: { function: "cos", of: { dimension: "angle" } } },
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
