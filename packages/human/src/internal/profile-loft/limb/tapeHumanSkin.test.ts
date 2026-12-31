import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_TAPE_DIRECTIONS } from "./HUMAN_TAPE_DIRECTIONS";
import { prepareHumanTape } from "./prepareHumanTape";
import { spanHumanSkin } from "./spanHumanSkin";
import { tapeHumanPoints } from "./tapeHumanPoints";
import { tapeHumanSkin } from "./tapeHumanSkin";

const near = (actual: number, expected: number, tolerance: number): void =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);

test("a tape round a circle is its circumference", (): void => {
  near(tapeHumanSkin(() => 100), 200 * Math.PI, 0.01);
});

test("a nested relief reading cannot overwrite the active hull or the next bare tape", () => {
  const workspace = prepareHumanTape();
  const samples = Float64Array.from({ length: 360 }, (_, i) => i > 20 && i < 50 ? 30 : 80);
  const starts = new Uint32Array(361);
  starts.fill(1, 1);
  const values = new Float64Array([1]);
  const expected = { terms: { starts, values }, value: 0 };
  const full = tapeHumanSkin(samples, expected);
  let reads = 0;
  const nested = { terms: { starts, get values() {
    ++reads;
    tapeHumanSkin((i) => i > 200 ? 20 : 120);
    return values;
  } }, value: 0 };
  assert.equal(tapeHumanSkin(samples, nested, workspace), full);
  assert.ok(reads > 0);
  assert.equal(nested.value, expected.value);
  const next = new Float64Array(360).fill(15);
  assert.equal(tapeHumanSkin(next, undefined, workspace), tapeHumanSkin(next));
});

test.each([0, 90])("a flat wall through %d degrees retains the supported derivatives", (angle) => {
  const rays = HUMAN_TAPE_DIRECTIONS;
  const radii = Float64Array.from(rays, (_, d) => {
    const normal = rays[(360 + d - angle) % 360]!.cos;
    return normal > 0 ? Math.min(100, 60 / normal) : 100;
  });
  const starts = new Uint32Array(361);
  const supported = angle + 90;
  starts.fill(1, supported + 1);
  const radial = new Float64Array(360).fill(NaN);
  const growth = { terms: { starts, values: Float64Array.of(2) }, radial, value: 0 };
  const girth = tapeHumanSkin(radii, growth);
  const tape = (step: number) => tapeHumanPoints(rays.map(({ cos, sin }, i): [number, number] => {
    const length = radii[i]! + (i === supported ? step : 0);
    return [length * cos, length * sin];
  }));
  near(girth, tape(0), 1e-9);
  const derivative = (tape(0.0001) - tape(-0.0001)) / 0.0002;
  assert.ok(derivative > 0);
  near(radial[supported]!, derivative, 1e-7);
  near(radial[angle]!, 0, 1e-10);
  near(growth.value, girth - 2 * derivative, 1e-6);
});

test("a second tape read halfway round does not overwrite the first semicircle", (): void => {
  const perimeter = (radius: number): number => 720 * radius * Math.sin(Math.PI / 360);
  let reads: number = 0;
  const outer: number = tapeHumanSkin((direction) => {
    ++reads;
    if (direction === 180) near(tapeHumanSkin(() => 50), perimeter(50), 1e-9);
    return 130;
  });
  assert.equal(reads, 360);
  near(outer, perimeter(130), 1e-9);
});

test.each(["bare", "raised", "hollow"])("growth of a tape on a %s oval scales only the underlying section", (shape): void => {
  const starts = new Uint32Array(361);
  const lifts: number[] = [];
  const bare: number[] = [];
  const height: number[] = [];
  for (let i: number = 0; i < 360; ++i) {
    const angle: number = i * Math.PI / 180;
    bare.push(1 / Math.hypot(Math.cos(angle) / 120, Math.sin(angle) / 80));
    const lift: number = shape === "bare" ? 0 : 4 + 2 * Math.cos(angle);
    const hollow: number = shape === "hollow" ? -35 * Math.exp(-(((i - 75) / 12) ** 2)) : 0;
    height.push(lift + hollow);
    if (lift) lifts.push(lift);
    if (hollow) lifts.push(hollow);
    starts[i + 1] = lifts.length;
  }
  // Rebuild the general convex hull for both perturbations. In a hollow,
  // the tape bridges some lifted points and their motion contributes nothing.
  const length = (scale: number): number => tapeHumanPoints(bare.map((radius, i): [number, number] => {
    const angle: number = i * Math.PI / 180;
    const r: number = scale * radius + height[i]!;
    return [r * Math.cos(angle), r * Math.sin(angle)];
  }));
  const terms = lifts.length ? { starts, values: Float64Array.from(lifts) } : undefined;
  const growth = { terms, value: NaN };
  const samples = Float64Array.from(bare, (radius, i) => radius + height[i]!);
  const girth: number = tapeHumanSkin(samples, growth);
  near(girth, length(1), 1e-9);
  assert.equal(girth, tapeHumanSkin(samples));
  if (!terms) assert.equal(growth.value, girth);
  else assert.ok(growth.value < girth);
  const step: number = 1e-5;
  near(growth.value, (length(1 + step) - length(1 - step)) / (2 * step), 1e-5);
});

test("a tape square to a cylinder reads the same girth from any direction", (): void => {
  // A neck of 50 mm radius, also where the middle of the tape lies beside the axis.
  near(tapeHumanSkin(() => 50), 314.159, 0.01);
  const beside = (direction: number): number => {
    const angle: number = direction * Math.PI / 180;
    const off: number = 10 * AutoMovieGeometryMath.sin(angle);
    return 10 * AutoMovieGeometryMath.cos(angle) + Math.sqrt(50 * 50 - off * off);
  };
  near(tapeHumanSkin(beside), 314.159, 0.02);
});

test("a tape follows a bulge and spans a hollow", (): void => {
  const lifted = (height: number) => (direction: number): number => {
    const offset: number = (direction - 90) / 10;
    return 100 + height * AutoMovieGeometryMath.exp(-offset * offset);
  };
  const bare: number = tapeHumanSkin(lifted(0));
  assert.ok(tapeHumanSkin(lifted(10)) > bare + 1);

  // The tape crosses a deep hollow on a chord. The skin itself is far longer there.
  const along = (radius: (direction: number) => number): number => Array.from({ length: 360 }, (_, i) => i).reduce(
    (sum, i) => sum + AutoMovieGeometryMath.hypot(radius(i + 1) - radius(i), radius(i) * Math.PI / 180), 0);
  const deep: number = tapeHumanSkin(lifted(-60));
  assert.ok(bare - 3 < deep && deep < bare);
  assert.ok(along(lifted(-60)) > bare + 50);
});

test("a tape grows with the section", (): void => {
  const oval = (scale: number) => (direction: number): number =>
    scale / AutoMovieGeometryMath.hypot(AutoMovieGeometryMath.cos(direction * Math.PI / 180) / 120, AutoMovieGeometryMath.sin(direction * Math.PI / 180) / 80);
  near(tapeHumanSkin(oval(2)), 2 * tapeHumanSkin(oval(1)), 1e-9);
});

test("pre-sampled 360-degree radii match direct tape and calliper reads with 360 evaluations", (): void => {
  let calls: number = 0;
  const oval = (direction: number): number => {
    ++calls;
    const rad: number = direction * Math.PI / 180;
    const offset: number = (direction - 60) / 18;
    return 1 / AutoMovieGeometryMath.hypot(AutoMovieGeometryMath.cos(rad) / 125, AutoMovieGeometryMath.sin(rad) / 88) + 6 * AutoMovieGeometryMath.exp(-offset * offset);
  };
  const sampled: Float64Array = Float64Array.from({ length: 360 }, (_, i) => oval(i));
  assert.equal(calls, 360);
  assert.ok(Object.is(tapeHumanSkin(sampled), tapeHumanSkin(oval)));
  assert.ok(Object.is(spanHumanSkin(sampled, 0), spanHumanSkin(oval, 0)));
  assert.ok(Object.is(spanHumanSkin(sampled, 90), spanHumanSkin(oval, 90)));
});
