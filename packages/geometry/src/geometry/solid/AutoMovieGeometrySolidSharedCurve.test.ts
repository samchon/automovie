import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AnalyticSolidShapes as Shape } from "../../internal/test/engine/AnalyticSolidShapes";
import { requireGeometryValue } from "../../internal/test/engine/geometry/requireGeometryValue";
import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { AutoMovieGeometrySolidMerge } from "./AutoMovieGeometrySolidMerge";
import { AutoMovieGeometrySolidSharedCurve } from "./AutoMovieGeometrySolidSharedCurve";
import type { IAutoMovieSolidSharedCurve } from "./IAutoMovieSolidSharedCurve";
import type { IAutoMovieSolidSurface } from "./IAutoMovieSolidSurface";

test("takes the side of a circular fold or smooth continuation under either loop direction", () => {
  const host = Shape.plane("plate", [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
  for (const radius of [4, 16]) {
    const fold = Shape.cylinder("wall", [0, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0], radius);
    for (const sense of [-1, 1]) {
      const loop: IAutoMovieSolidSharedCurve.Loop = (t) => {
        const x = radius * AutoMovieGeometryMath.cos(t);
        const y = sense * radius * AutoMovieGeometryMath.sin(t);
        return {
          point: [x, y], first: [-sense * y, sense * x], second: [-x, -y],
        };
      };
      for (const part of [fold, host]) {
        const made = AutoMovieGeometrySolidSharedCurve.create({
          part, host: { type: "surface", surface: host }, loop, count: 24,
          tolerance: 1e-9 * radius, grazing: 0.05, keep: "outside",
          start: part === fold ? [0, 0] : [radius, 0],
        });
        assert.ok(made.shared !== null, JSON.stringify(made.diagnostics));
        const shared = made.shared;
        for (const t of [0, 0.27, -0.71]) {
          const p = shared.curve.at(t);
          assert.ok(p !== null);
          assert.equal(shared.arc(p), part === fold ? "fold" : "smooth");
          const toward = requireGeometryValue(shared.toward(p));
          assert.ok(toward !== null);
          assert.ok(nclose(Shape.dot(toward.host, p.point), radius, radius * 1e-9));
          if (part === fold) assert.ok(nclose(toward.part[2], 1, 1e-9));
          else assert.ok(nclose(Shape.dot(toward.part, p.point), -radius, radius * 1e-9));
          assert.equal(requireGeometryValue(shared.toward({ ...p, tangent: [0, 0, 0] })), null);
        }
      }
    }
  }
});

test("reads both declared chords, their lean and the mapped loop on a skew tube", () => {
  for (const radius of [8, 24]) {
    for (const tilt of [-0.25, 0.25]) {
      // A sheared tube cuts z=0 on a circle. Its station line leans
      // along the tangent at t=0, so its square rail has no y motion.
      const host = Shape.plane("sheet", [0, 0, 0], [1, 0, 0], [0, 1, 0], [0, 0, 1]);
      const tube = Shape.cylinder("tube", [0, 0, 0], [0, 0, 1], [1, 0, 0], [0, 1, 0], radius);
      const part: IAutoMovieSolidSurface = {
        ...tube,
        jet(s, t) {
          const jet = requireGeometryValue(tube.jet(s, t));
          jet.p[1] += tilt * s;
          jet.u[1] = tilt;
          return { success: true, value: jet };
        },
      };
      const input: IAutoMovieSolidSharedCurve.IInput = {
        host: { type: "surface", surface: host }, part, count: 24, keep: "outside",
        start: [0, 0], tolerance: 1e-9 * radius, grazing: 0.05,
        loop(t) {
          const x = radius * AutoMovieGeometryMath.cos(t);
          const y = radius * AutoMovieGeometryMath.sin(t);
          return { point: [x, y], first: [-y, x], second: [-x, -y] };
        },
      };
      const { shared } = AutoMovieGeometrySolidSharedCurve.create(input);
      assert.ok(shared !== null);
      const chord = radius / 8;
      for (const lean of [0, 1]) {
        const result = AutoMovieGeometrySolidMerge.create({
          ...input,
          seed: { phi: 0, s: 0, y: radius, theta: 0 },
          parameter: { kind: "arc", lean: true },
          curve: shared.curve, toward: shared.toward,
          width: {
            host: (t) => chord * (2 + AutoMovieGeometryMath.sin(t) / 4),
            part: { type: "sampled", width: () => chord },
            lean: () => lean,
          },
        });
        assert.ok(result.join !== null, JSON.stringify(result.diagnostics));
        const join = result.join;
        const loop = requireGeometryValue(join.loop(4));
        assert.ok(loop !== null);
        const distance = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number => {
          const diff = Shape.sum([1, a], [-1, b]);
          return Math.sqrt(Shape.dot(diff, diff));
        };
        for (const [i, width] of [2, 2.25, 2, 1.75].entries()) {
          const t = i * Math.PI / 2;
          const rail = requireGeometryValue(join.rail(t));
          const column = requireGeometryValue(join.column(t));
          assert.ok(rail !== null && column !== null);
          const widths = join.widths(t);
          // Use the requested contact tolerance for world chord lengths.
          assert.ok(nclose(widths.host, width * chord, input.tolerance));
          assert.ok(widths.part !== null && nclose(widths.part, chord, input.tolerance));
          assert.ok(nclose(distance(rail.hostPoint, rail.curve.point), width * chord, input.tolerance));
          assert.ok(nclose(distance(rail.partPoint, rail.curve.point), chord, input.tolerance));
          assert.deepEqual(join.explain(t)?.rail, rail);
          assert.deepEqual(column.start.point, rail.hostPoint);
          assert.deepEqual(column.end.point, rail.partPoint);
          assert.deepEqual(loop[i], rail.host);
          if (i === 0) {
            if (lean === 0) assert.ok(nclose(rail.partPoint[1], 0, input.tolerance));
            else assert.ok(rail.partPoint[1] * tilt > 0);
          }
        }
      }
    }
  }
});
