import { nclose } from "@automovie/config";
import type { IAutoMovieModelDraw, IAutoMovieModelSolve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { drawModel } from "./drawModel";

test("projects an inclined shaft and recovers its slope, inclination and signed offsets", () => {
  const input: IAutoMovieModelDraw = {
    family: "link",
    units: {
      length: "m", slope: "degrees", run: "m", rise: "m", angle: "degrees",
      across: "m", along: "m", other: "m", offset: "m",
    },
    fixed: { length: 5, slope: -30 },
    laws: {
      run: { type: "projection", length: "length", angle: "slope", axis: "along" },
      rise: { type: "projection", length: "length", angle: "slope", axis: "across" },
      angle: { type: "inclination", rise: "rise", run: "run" },
      across: { type: "incline", projection: "rise", angle: "angle", axis: "across" },
      along: { type: "incline", projection: "run", angle: "angle", axis: "along" },
      other: { type: "run", rise: "rise", angle: "slope" },
      offset: { type: "offset", distance: "length", perpendicular: "run", sense: "negative" },
    },
  };
  const result = drawModel(input);
  assert.ok(result.success);
  const d = result.value.dimensions;
  for (const [name, want] of Object.entries({
    rise: -2.5, run: 2.5 * Math.sqrt(3), angle: -30, across: 5, along: 5,
    other: 2.5 * Math.sqrt(3), offset: -2.5,
  })) assert.ok(Math.abs(d[name]! - want) < 1e-13, name);
  assert.equal(drawModel({ ...input, units: { ...input.units, slope: "m" } }).success, false);
});

test("reports unreachable offsets and singular slopes and preserves lengths whose squares overflow", () => {
  const input: IAutoMovieModelDraw = {
    family: "clearance",
    units: { radius: "m", height: "m", reach: "m", angle: "degrees", run: "m" },
    fixed: { radius: 5e200, height: -4e200, angle: 90 },
    laws: {
      reach: { type: "offset", distance: "radius", perpendicular: "height", sense: "positive" },
      run: { type: "run", rise: "height", angle: "angle" },
    },
  };
  const result = drawModel(input);
  assert.ok(result.success);
  assert.equal(Math.abs(result.value.dimensions.run!), 0);
  assert.ok(Math.abs(result.value.dimensions.reach! / 1e200 - 3) < 1e-14);
  for (const fixed of [{ radius: 3 }, { angle: 180 }]) {
    const bad = drawModel({ ...input, fixed: { ...input.fixed, ...fixed } });
    assert.equal(bad.success, false);
  }
});

/** The semi-axis at which an ellipse is as long once round as `girth`. */
function ellipse(
  radii: IAutoMovieModelSolve.IOutline["outline"][number] extends infer Entry
    ? Entry extends { readonly radii: infer Radii } ? Radii : never
    : never,
  girth: string,
): IAutoMovieModelSolve {
  return {
    type: "solve",
    measure: { outline: [{ center: { x: 0, y: 0 }, radii, from: 0, to: 360 }] },
    value: { dimension: girth },
    minimum: 0,
    maximum: { operator: "/", left: { dimension: girth }, right: 4 },
  };
}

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
        y: {
          ...ellipse({ x: { dimension: "x" }, y: { dimension: "y" } }, "perimeter"),
          get value(): { dimension: string } { ++reads; return { dimension: "perimeter" }; },
        },
        opening: { operator: "-", left: { operator: "*", left: 2, right: { dimension: "y" } }, right: 0.25 },
        tip: { operator: "+", left: { dimension: "y" }, right: 0.125 },
      },
    });
    assert.ok(result.success);
    // A preset bypasses the inversion. Both dependants share one active solve.
    assert.equal(reads, preset ? 0 : 1);
    return result.value.dimensions;
  }
  // E(1/2) as in the case of two proportional radii below. Swap the long and short axes.
  const perimeter = 4 * 1.3506438810476755;
  const wide = measure(2, perimeter);
  assert.ok(nclose(wide.y!, Math.SQRT1_2, 2e-15));
  assert.ok(nclose(wide.opening!, Math.SQRT2 - 0.25, 4e-15));
  assert.ok(nclose(wide.tip!, Math.SQRT1_2 + 0.125, 2e-15));
  assert.ok(nclose(measure(Math.SQRT2, perimeter).y!, 1, 2e-15));
  assert.ok(nclose(measure(2, 2 * Math.PI).opening!, 1.75, 4e-15));
  assert.ok(nclose(measure(2, 4, true).tip!, 1.125, 0));
  assert.ok(nclose(wide.y!, Math.SQRT1_2, 2e-15));
});

test("a missing ellipse axis requires metre lengths and a perimeter round the known one", (): void => {
  const input: IAutoMovieModelDraw = {
    family: "loop", units: { perimeter: "m", x: "m", y: "m" }, fixed: { x: 1, perimeter: 6 },
    laws: { y: ellipse({ x: { dimension: "x" }, y: { dimension: "y" } }, "perimeter") },
  };
  for (const change of [
    { fixed: { x: -1, perimeter: 6 } }, { fixed: { x: 1, perimeter: 3 } },
    ...["x", "perimeter", "y"].map((key) => ({ units: { ...input.units, [key]: "kg" as const } })),
  ]) {
    const result = drawModel({ ...input, ...change });
    assert.ok(!result.success);
    assert.deepEqual(result.errors.map((item) => item.segments), [["laws", "y"]]);
  }
  // Four times the known radius goes there and back along a flat ellipse.
  const flat = drawModel({ ...input, fixed: { x: 1, perimeter: 4 } });
  assert.ok(flat.success);
  assert.equal(flat.value.dimensions.y, 0);
  assert.equal(drawModel({ ...input, fixed: { x: 1, perimeter: 3 } }).value?.dimensions.y, 0);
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
  const along = {
    operator: "/", left: { operator: "*", left: { dimension: "a" }, right: { dimension: "z" } }, right: { dimension: "x" },
  } as const;
  const input: IAutoMovieModelDraw = {
    family: "section",
    units: { girth: "m", x: "", z: "", a: "m", b: "m", diagonal: "m", projected: "m", angle: "degrees" },
    fixed: { girth: 4 * 1.3506438810476755, x: 1, z: Math.SQRT1_2, angle: 120 },
    laws: {
      a: ellipse({ x: { dimension: "a" }, y: along }, "girth"),
      b: along,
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
