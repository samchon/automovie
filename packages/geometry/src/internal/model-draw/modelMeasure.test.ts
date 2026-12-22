import { nclose } from "@automovie/config";
import type { IAutoMovieModelDraw, IAutoMovieModelOctave } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { modelCourse } from "../model-runtime/modelCourse";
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

test("a section recovers the side that gives its own area back", (): void => {
  const input: IAutoMovieModelDraw = {
    family: "sail",
    units: { sail: "m2", boom: "m", luff: "m", head: "m2", wide: "", long: "", width: "m", length: "m" },
    // A triangle of 3 by 4 covers 6. An ellipse of full axes 2 and 6 covers 3 pi.
    fixed: { sail: 6, boom: 3, head: 3 * Math.PI, wide: 1, long: 3 },
    laws: {
      luff: { type: "section-side", section: "triangle", area: "sail", other: "boom" },
      width: { type: "section-side", section: "ellipse", area: "head", across: "wide", along: "long", axis: "across" },
      length: { type: "section-side", section: "ellipse", area: "head", across: "wide", along: "long", axis: "along" },
    },
  };
  const result: ReturnType<typeof drawModel> = drawModel(input);
  assert.ok(result.success);
  const { luff, width, length } = result.value.dimensions;
  assert.equal(luff, 4);
  assert.ok(nclose(width!, 2, 2e-15) && nclose(length!, 6, 2e-15));
  assert.ok(!drawModel({ ...input, units: { ...input.units, sail: "m" } }).success);
  assert.ok(!drawModel({ ...input, fixed: { ...input.fixed, boom: 0 } }).success);
});

test("a volume over the area of a square drum gives its depth", (): void => {
  const input: IAutoMovieModelDraw = {
    family: "drum", units: { radius: "m", mouth: "m2", load: "m3", depth: "m" },
    // Corners sqrt(2) from the centre make a square of side 2.
    fixed: { radius: Math.SQRT2, load: 6 },
    laws: {
      mouth: { type: "polygon-area", radius: "radius", sides: 4 },
      depth: { operator: "/", left: { dimension: "load" }, right: { dimension: "mouth" } },
    },
  };
  const result: ReturnType<typeof drawModel> = drawModel(input);
  assert.ok(result.success);
  assert.ok(nclose(result.value.dimensions.mouth!, 4, 2e-15));
  assert.ok(nclose(result.value.dimensions.depth!, 1.5, 2e-15));
  for (const sides of [2, 4.5])
    assert.ok(!drawModel({ ...input, laws: { ...input.laws, mouth: { type: "polygon-area", radius: "radius", sides } } }).success);
});

test("a cut dome, a rope with a half circle and a square floor keep their known sizes", (): void => {
  const input: IAutoMovieModelDraw = {
    family: "rounds",
    units: { cut: "m", ball: "m", leg: "m", bend: "m", rope: "m", floor: "m", clear: "m" },
    // From -30 degrees to the pole a sphere of radius 2 is 3 high.
    fixed: { cut: 3, leg: 1.5, bend: 0.5, floor: Math.SQRT2 },
    laws: {
      ball: { type: "dome-radius", height: "cut", from: -30, to: 90 },
      rope: { type: "run-length", straights: ["leg", "leg"], arcs: [{ radius: "bend", sweep: 180 }] },
      clear: { type: "inscribed-side", diameter: "floor", ratio: 1 },
    },
  };
  const result: ReturnType<typeof drawModel> = drawModel(input);
  assert.ok(result.success);
  const { ball, rope, clear } = result.value.dimensions;
  assert.ok(nclose(ball!, 2, 2e-15) && nclose(rope!, 3 + Math.PI / 2, 2e-15) && nclose(clear!, 1, 2e-15));
  for (const [from, to] of [[90, -30], [0, 91]] as const)
    assert.ok(!drawModel({ ...input, laws: { ...input.laws, ball: { type: "dome-radius", height: "cut", from, to } } }).success);
  assert.ok(!drawModel({ ...input, fixed: { ...input.fixed, bend: -0.5 } }).success);
});

test("a leaf clears its opening less what its own corners still cover", (): void => {
  const width: number = 0.9;
  const thickness: number = 0.04;
  function clear(angle: number): number {
    const result: ReturnType<typeof drawModel> = drawModel({
      family: "door", units: { width: "m", thickness: "m", swing: "degrees", clear: "m" },
      fixed: { width, thickness, swing: angle },
      laws: { clear: { type: "swing-clearance", width: "width", thickness: "thickness", angle: "swing" } },
    });
    assert.ok(result.success);
    return result.value.dimensions.clear!;
  }
  assert.equal(clear(0), 0);
  // A little open, the back corner still reaches past the latch edge.
  assert.equal(clear(2), 0);
  assert.ok(nclose(clear(90), width - thickness, 2e-15));
  assert.ok(nclose(clear(180), width, 2e-15));
  // Turn the four corners of the leaf about its hinge and measure what they cover.
  for (const angle of [30, 60, 120, 160]) {
    const turn: number = angle * (Math.PI / 180);
    const reach: number = Math.max(...[[0, 0], [width, 0], [0, -thickness], [width, -thickness]].map(
      ([x, z]) => x! * Math.cos(turn) - z! * Math.sin(turn)));
    assert.ok(nclose(clear(angle), width - reach, 1e-14));
  }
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
