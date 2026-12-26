import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple, IAutoMovieGeometryError } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AnalyticSolidShapes as Shape } from "../../internal/test/engine/AnalyticSolidShapes";
import { requireGeometryValue } from "../../internal/test/engine/geometry/requireGeometryValue";
import { AutoMovieGeometrySolidTrim as Trim } from "./AutoMovieGeometrySolidTrim";
import type { IAutoMovieSolidSurface } from "./IAutoMovieSolidSurface";

test("tracks elliptical landmarks with inward perpendicular ribbons on both chart windings", () => {
  for (const size of [0.5, 4]) {
    for (const sign of [-1, 1]) {
      const x: AutoMovieVector3Tuple = sign > 0 ? [1, 0, 0] : [0, 0, 1];
      const y: AutoMovieVector3Tuple = [0, 1, 0];
      const plane = Shape.plane("sheet", [0, 0, 0], x, y, Shape.cross(x, y));
      const feet: [number, number][] = [
        [size, 0], [0, sign * 2 * size], [-size, 0], [0, -sign * 2 * size],
      ];
      const landmarks = feet.map(([u, v]) => Shape.sum([u, x], [v, y]));
      const tolerance = size * 1e-9;
      const result = Trim.create(
        plane, landmarks, feet.map(([station, phase]) => ({ station, phase })), tolerance,
      );
      assert.deepEqual(result.diagnostics, []);
      assert.ok(result.trim !== null);
      const trim = result.trim;
      assert.ok(trim.inside(0, 0));
      assert.ok(!trim.inside(3 * size, 0));
      for (const [i, [u, v]] of feet.entries()) {
        const t = (i - 4) * Math.PI / 2;
        const [a, b, du, dv] = trim.at(t);
        assert.ok(nclose(a, u, tolerance) && nclose(b, v, tolerance));
        const ribbon = requireGeometryValue(trim.ribbon(t, size));
        const tangent = Shape.sum([du, x], [dv, y]);
        assert.ok(nclose(Shape.dot(ribbon.first, tangent), 0, 2 * size * tolerance));
        assert.ok(nclose(Shape.dot(ribbon.first, ribbon.first), size * size, 2 * size * tolerance));
        assert.ok(Shape.dot(landmarks[i]!, ribbon.first) < 0);
        assert.ok(ribbon.second.every((value) => nclose(value, 0, tolerance)));
      }
    }
  }
});

test("refuses a transverse ribbon where a chart loses rank between admitted samples", () => {
  const chart: [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];
  const guesses = chart.map(([station, phase]) => ({ station, phase }));
  const plane = Shape.plane("reference", [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  const fit = (face: IAutoMovieSolidSurface) => Trim.create(
    face, chart.map(([u, v]) => requireGeometryValue(face.jet(u, v)).p), guesses, 1e-9,
  );
  const reference = fit(plane);
  assert.ok(reference.trim !== null);
  const phase = Math.PI / (4 * Trim.DENSITY);
  const [station] = reference.trim.at(phase);
  // x = (u - station)^3 keeps every landmark regular. Only its
  // derivative vanishes at the station halfway between the first two samples.
  const result = fit({
    name: "cubic", orientation: 1,
    jet: (u, v) => {
      const d = u - station;
      return { success: true, value: {
        p: [d * d * d, v, 0], u: [3 * d * d, 0, 0], v: [0, 1, 0],
        uu: [6 * d, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0],
      } };
    },
  });
  assert.ok(result.trim !== null, JSON.stringify(result.diagnostics));
  const regular = requireGeometryValue(result.trim.ribbon(0, 1));
  assert.ok(nclose(Shape.dot(regular.first, regular.first), 1, 1e-9));
  const singular = result.trim.ribbon(phase, 1);
  assert.ok(!singular.success, JSON.stringify(singular));
  assert.equal(singular.value, null);
  assert.equal(singular.errors[0]!.kind, "surface");
  assert.deepEqual(requireGeometryValue(result.trim.ribbon(0, 1)), regular);
});

test("checks the requested ribbon between samples before reading the chart and keeps its warnings", (): void => {
  // Rotating the four landmarks by a small angle puts the largest station
  // between the first two polygon samples of the interpolating cubic.
  const d: number = 1 / Trim.DENSITY;
  const chart: [number, number][] = [[1, -d], [d, 1], [-1, d], [-d, -1]];
  const guesses = chart.map(([station, phase]) => ({ station, phase }));
  const plane: IAutoMovieSolidSurface = Shape.plane(
    "sheet", [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1],
  );
  function fit(face: IAutoMovieSolidSurface) {
    const points = chart.map(([u, v]) => requireGeometryValue(face.jet(u, v)).p);
    const result = Trim.create(face, points, guesses, 1e-9);
    assert.ok(result.trim !== null, JSON.stringify(result.diagnostics));
    return result.trim;
  }
  const reference = fit(plane);
  const t: number = Math.PI / (4 * Trim.DENSITY);
  const high: number = reference.at(t)[0];
  const edge: number = Math.max(reference.at(0)[0], reference.at(2 * t)[0]);
  assert.ok(high > edge);
  let reads: number = 0;
  const cropped = fit({
    ...plane,
    domain: [-2, (edge + high) / 2],
    jet(u, v) {
      ++reads;
      return plane.jet(u, v);
    },
  });
  reads = 0;
  const outside = cropped.ribbon(t, 1);
  assert.ok(!outside.success);
  assert.equal(outside.errors[0]!.path, "$input.t");
  assert.equal(outside.errors[0]!.value, t);
  assert.equal(reads, 0);
  assert.deepEqual(cropped.ribbon(0, 1), reference.ribbon(0, 1));
  assert.equal(reads, 1);

  const note: IAutoMovieGeometryError = {
    domain: "geometry", kind: "surface", severity: "warning", path: "chart",
    value: high, expected: "A regular station.", reason: "The cubic has a stationary point.",
    fix: "Check the transverse direction.",
  };
  const cubic = fit({
    name: "cubic", orientation: 1,
    jet(u, v) {
      const x: number = u - high;
      return {
        success: true,
        value: {
          p: [x * x * x, v, 0], u: [3 * x * x, 0, 0], v: [0, 1, 0],
          uu: [6 * x, 0, 0], uv: [0, 0, 0], vv: [0, 0, 0],
        },
        ...(x === 0 ? { warnings: [note] } : {}),
      };
    },
  });
  const rejected = cubic.ribbon(t, 1);
  assert.ok(!rejected.success);
  assert.deepEqual(rejected.warnings, [note]);
  assert.equal(rejected.errors[0]!.value, t);
  assert.ok(cubic.ribbon(0, 1).success);
});
