import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IAutoMovieViewPart } from "../loft/IAutoMovieViewPart";
import { AutoMovieGeometryViewAxis } from "../surface/AutoMovieGeometryViewAxis";
import { AutoMovieGeometryViewSection } from "../surface/AutoMovieGeometryViewSection";
import { AutoMovieGeometryViewCurves } from "./AutoMovieGeometryViewCurves";

describe("AutoMovieGeometryViewCurves", (): void => {
  test("verifies create and at across scales, axes and refusals", (): void => {
    const rho: number = AutoMovieGeometryViewSection.ELLIPSE;
    const mkLine = (v0: number, v1: number, h: number): IAutoMovieViewPart.IOutline => ({
      knots: [
        { site: "s0", station: 0, value: v0 },
        { site: "s1", station: h, value: v1 },
      ],
    });

    for (const scale of [0.1, 1, 10]) {
      const a: number = 30 * scale;
      const b: number = 20 * scale;
      const h: number = 40 * scale;
      const axis = AutoMovieGeometryViewAxis.horizontal();
      const part: IAutoMovieViewPart = {
        name: `part_${scale}`,
        axis,
        stations: [0, h],
        order: 4,
        samples: 8,
        front: { positive: mkLine(a, a, h), negative: mkLine(-a, -a, h) },
        side: { positive: mkLine(b, b, h), negative: mkLine(-b, -b, h) },
        fullness: { kind: "shoulder", shoulder: mkLine(rho, rho, h) },
      };

      const built = AutoMovieGeometryViewCurves.create(part);
      assert.equal(built.diagnostics.length, 0);
      assert.equal(built.curves.length, 4);

      const frontPos = AutoMovieGeometryViewCurves.at(built.curves[0]!, axis, 0.5 * h);
      assert.equal(frontPos.success, true);
      if (frontPos.success) {
        assert.ok(Math.abs(frontPos.value.point[0] - a) <= 1e-9 * scale);
        assert.ok(Math.abs(frontPos.value.point[1] - 0.5 * h) <= 1e-9 * scale);
      }

      const sidePos = AutoMovieGeometryViewCurves.at(built.curves[2]!, axis, 0.5 * h);
      assert.equal(sidePos.success, true);
      if (sidePos.success) assert.ok(Math.abs(sidePos.value.point[2] - b) <= 1e-9 * scale);
    }

    // Refusals: missing outline and pole without stations
    const emptyAxis = AutoMovieGeometryViewAxis.horizontal();
    assert.equal(
      AutoMovieGeometryViewCurves.at(
        { name: "front.positive", direction: "u", outline: null },
        emptyAxis,
        5,
      ).success,
      false,
    );
    const badPart: IAutoMovieViewPart = {
      name: "bad",
      axis: emptyAxis,
      stations: [],
      order: 4,
      samples: 8,
      pole: "bottom",
      front: { positive: mkLine(10, 10, 10), negative: mkLine(-10, -10, 10) },
      side: { positive: mkLine(10, 10, 10), negative: mkLine(-10, -10, 10) },
      fullness: { kind: "shoulder", shoulder: mkLine(rho, rho, 10) },
    };
    const badBuilt = AutoMovieGeometryViewCurves.create(badPart);
    assert.ok(badBuilt.diagnostics.length > 0);
  });
});
