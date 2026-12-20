import type { IAutoMovieModelDraw, IAutoMovieModelOctave } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { modelCourse } from "../model-runtime/modelCourse";
import { drawModel } from "./drawModel";

test("octave distances follow repeated stops from the nut independently of the copy count", (): void => {
  const scale: number = 0.625;
  const law: IAutoMovieModelOctave = { type: "octave", length: "scale", step: 0, octave: 12 };
  const result: ReturnType<typeof drawModel> = drawModel({
    family: "fingerboard",
    units: { scale: "m", nut: "m", first: "m", middle: "m", joint: "m", second: "m" },
    fixed: { scale },
    laws: {
      nut: law, first: { ...law, step: 1 }, middle: { ...law, step: 12 },
      joint: { ...law, step: 14 }, second: { ...law, step: 14, octave: 7 },
    },
  });
  assert.ok(result.success);
  const { nut, first, middle, joint, second } = result.value.dimensions;
  assert.equal(nut, 0);
  assert.equal(middle, scale / 2);
  assert.equal(second, 3 * scale / 4);
  for (const count of [15, 21]) {
    const course: ReturnType<typeof modelCourse> = modelCourse({
      count, course: { type: "line", along: "x", align: "min", length: scale, space: { octave: 12 } },
    });
    assert.equal(first, course.frame(1, () => assert.fail()).translation.x);
    assert.equal(joint, course.frame(14, () => assert.fail()).translation.x);
  }
});

test("octave stops require a usable length, whole step and representable interior distance", (): void => {
  const law: IAutoMovieModelOctave = { type: "octave", length: "scale", step: 1, octave: 12 };
  const result: ReturnType<typeof drawModel> = drawModel({
    family: "fingerboard",
    units: {
      scale: "m", empty: "m", ratio: "", tiny: "m",
      collapsed: "m", end: "m", fraction: "m", negative: "m", out: "m", start: "m", unit: "m", zero: "m",
    },
    fixed: { scale: 1, empty: 0, ratio: 1, tiny: Number.MIN_VALUE },
    laws: {
      collapsed: { ...law, length: "empty" }, end: { ...law, step: 54, octave: 1 },
      fraction: { ...law, step: 0.5 }, negative: { ...law, step: -1 },
      out: { ...law, step: 2 ** 32, octave: 2 ** 32 }, start: { ...law, length: "tiny" },
      unit: { ...law, length: "ratio" }, zero: { ...law, step: 0, octave: 0 },
    },
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error) => error.segments), [
    ["laws", "collapsed"], ["laws", "end"], ["laws", "fraction"], ["laws", "negative"],
    ["laws", "out"], ["laws", "start"], ["laws", "unit"], ["laws", "zero"],
  ]);
});

test("a stop at the nut still reports a nonfinite octave at the authored field", (): void => {
  const result: ReturnType<typeof drawModel> = drawModel({
    family: "fingerboard", units: { scale: "m", nut: "m" }, fixed: { scale: 1 },
    laws: { nut: { type: "octave", length: "scale", step: 0, octave: Infinity } },
  });
  assert.ok(!result.success);
  assert.deepEqual(result.errors.map((error) => error.segments), [["laws", "nut", "octave"]]);
});

test("a scale cannot depend on a stop that bounds its own input", (): void => {
  const result: ReturnType<typeof drawModel> = drawModel({
    family: "fingerboard", units: { width: "m", area: "m2", scale: "m", stop: "m", length: "m" },
    fixed: { width: 2, length: 1 },
    laws: {
      area: { operator: "*", left: { dimension: "width" }, right: { dimension: "length" } },
      scale: { operator: "/", left: { dimension: "area" }, right: { dimension: "width" } },
      stop: { type: "octave", length: "scale", step: 12, octave: 12 },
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
    laws: { slope: { type: "incline", run: "run", angle: "angle" } },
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
