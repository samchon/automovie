import { AutoMovieGeometryMath } from "@automovie/geometry";
import assert from "node:assert/strict";
import { test } from "vitest";

import { spanHumanSkin } from "./spanHumanSkin";
import { tapeHumanSkin } from "./tapeHumanSkin";

const near = (actual: number, expected: number, tolerance: number): void =>
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} is not ${expected}`);

test("a tape round a circle is its circumference", (): void => {
  near(tapeHumanSkin(() => 100), 200 * Math.PI, 0.01);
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
