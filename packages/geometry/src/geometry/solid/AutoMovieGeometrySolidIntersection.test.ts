import { nclose } from "@automovie/config";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AnalyticSolidShapes as Shape } from "../../internal/test/engine/AnalyticSolidShapes";
import { AutoMovieGeometrySolidIntersection } from "./AutoMovieGeometrySolidIntersection";
import type { IAutoMovieSolidIntersection } from "./IAutoMovieSolidIntersection";

test("keeps contact position, velocity and acceleration on the same circle under three trace clocks", () => {
  const origin: AutoMovieVector3Tuple = [0, 0, 0];
  const frames: AutoMovieVector3Tuple[][] = [
    [[1, 0, 0], [0, 1, 0], [0, 0, 1]],
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]],
  ];
  for (const frame of frames) {
    const [x, y, z] = [frame[0]!, frame[1]!, frame[2]!];
    for (const radius of [2, 32]) {
      const plane = Shape.plane("base", origin, x, y, z);
      const input: IAutoMovieSolidIntersection.IInput = {
        part: Shape.cylinder("wall", origin, z, x, y, radius),
        host: { type: "surface", surface: plane },
        count: 24,
        tolerance: 1e-9 * radius,
        grazing: 0.05,
        seed: { phi: 0, s: 0, y: radius, theta: 0 },
      };
      const clocks: IAutoMovieSolidIntersection.IParameter[] = [
        { kind: "phase" },
        { kind: "angle", centre: origin, normal: z, reference: y },
        { kind: "arc" },
      ];
      for (const parameter of clocks) {
        const result = AutoMovieGeometrySolidIntersection.trace({ ...input, parameter });
        assert.deepEqual(result.diagnostics, []);
        assert.ok(result.curve !== null);
        const curve = result.curve;
        const zero = curve.points[0]!.t;
        if (parameter.kind === "angle")
          assert.ok(nclose(zero, -Math.PI / 2, input.tolerance / radius));
        for (const t of [zero, zero - 0.31, zero + 0.63, zero + 4 * Math.PI]) {
          const sample = curve.at(t);
          assert.ok(sample !== null);
          const { point: p, tangent: v, second: a } = sample;
          // Differentiate the two constraints z = 0 and p.p = r².
          // Allow one trace tolerance per product operand, in squared millimetres.
          const error = 2 * radius * input.tolerance;
          assert.ok(nclose(Shape.dot(p, p), radius * radius, error));
          assert.ok(nclose(Shape.dot(p, v), 0, error));
          assert.ok(nclose(Shape.dot(p, a), -Shape.dot(v, v), error));
          for (const vector of [p, v, a])
            assert.ok(nclose(Shape.dot(vector, z), 0, input.tolerance));
          assert.ok(Shape.dot(v, v) > 0);
          if (parameter.kind !== "arc")
            assert.ok(nclose(Shape.dot(v, v), radius * radius, error));
        }
      }
      const invalid = AutoMovieGeometrySolidIntersection.trace({
        ...input, parameter: { kind: "angle", centre: origin, normal: z, reference: z },
      });
      assert.equal(invalid.curve, null);
      assert.deepEqual(invalid.diagnostics.map((entry) => entry.contract), ["parameter"]);
    }
  }
});
