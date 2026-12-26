import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSweep, IAutoMovieSweepSectionSketch } from "@automovie/interface";

import { AutoMovieGeometrySweep } from "./AutoMovieGeometrySweep";

/** A straight round bar of radius a quarter of the scale and twice the scale long. */
function bar(scale: number): IAutoMovieSweep {
  return {
    spine: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 2 * scale, z: 0 }], normal: { x: 0, y: 0, z: 1 } },
    stations: [{ at: 0, section: {
      type: "superellipse", right: scale / 4, left: scale / 4, up: scale / 4, down: scale / 4,
      exponents: { upperRight: 2, upperLeft: 2, lowerLeft: 2, lowerRight: 2 },
    } }],
  };
}

/** Four conics that draw a circle exactly. */
function circle(r: number): IAutoMovieSweepSectionSketch {
  const corners = [{ x: r, y: 0 }, { x: 0, y: r }, { x: -r, y: 0 }, { x: 0, y: -r }];
  return { type: "sketch", segments: corners.map((p0, i) => {
    const p2 = corners[(i + 1) % 4]!;
    return { kind: "conic", p0, p1: { x: p0.x + p2.x, y: p0.y + p2.y }, p2, weight: Math.SQRT1_2 };
  }) };
}

const CUBE = [[0, 3, 2, 1], [4, 5, 6, 7], [0, 1, 5, 4], [1, 2, 6, 5], [2, 3, 7, 6], [3, 0, 4, 7]];

describe.each([0.1, 1, 10])("AutoMovieGeometrySweep at scale %d", (scale) => {
  const near = (a: number, b: number): void => assert.ok(Math.abs(a - b) <= 1e-11 * scale, `${a} against ${b}`);
  const { spine } = bar(scale);

  test("reads curves between knots and round sections", () => {
    near(AutoMovieGeometrySweep.interpolateMonotone({ knots: [0, 0.5, 1], values: [scale, 2 * scale, 3 * scale] })(0.25), 1.5 * scale);
    near(AutoMovieGeometrySweep.compileSweepProfile([{ at: 0, value: scale }, { at: 1, value: 2 * scale }], "scale")(0.5), 1.5 * scale);
    const round = AutoMovieGeometrySweep.parameterizeSweepSection(circle(scale));
    assert.equal(round.segments, 4);
    near(round.point(0.25).y, scale);
    near(AutoMovieGeometrySweep.sampleSketchSection(circle(scale), 0.25).y, scale);
  });

  test("carries a frame along a spine", () => {
    const framed = AutoMovieGeometrySweep.frameSweepSpine(spine);
    const loaded = AutoMovieGeometrySweep.loadSweepSpine(spine, true);
    assert.ok(framed.success && loaded.success);
    near(framed.value.length, 2 * scale);
    near(AutoMovieGeometrySweep.pathSweepTransport(loaded.value).point(0.5).y, scale);
    const transport = AutoMovieGeometrySweep.transportSweepSpine(2, true);
    transport.points.set([0, 0, 0, 0, 2 * scale, 0]);
    transport.normal.set([0, 0, 1]);
    transport.update();
    near(transport.length(), 2 * scale);
    const orientation = AutoMovieGeometrySweep.orientSweep({ transport, knots: new Float64Array([0, 1]), fixed: false });
    orientation.update();
    const frame: Float64Array = new Float64Array(12);
    orientation.frame(0.5, frame, 0);
    near(frame[1]!, scale);
    near(frame[5]!, 1);
  });

  test("draws a bar as long as its spine", () => {
    const drawn = AutoMovieGeometrySweep.meshSweep({ sweep: bar(scale) });
    assert.ok(drawn.success);
    const heights: number[] = Array.from(drawn.value.positions).filter((_, i) => i % 3 === 1);
    near(Math.min(...heights), 0);
    near(Math.max(...heights), 2 * scale);
  });

  test("finds the cage whose limit surface passes through a cube's corners", () => {
    const targets: number[] = [0, 1].flatMap((z) => [[0, 0, z], [1, 0, z], [1, 1, z], [0, 1, z]]).flat().map((n) => n * scale);
    const stencil = AutoMovieGeometrySweep.stencilSubdivisionLimit(CUBE, 8);
    assert.equal(stencil.count, 8);
    const residual: number = AutoMovieGeometrySweep.solveSubdivisionLimit({
      stencil, targets, free: new Uint8Array(8).fill(1), positions: new Float64Array(24), scratch: new Float64Array(24),
    });
    assert.ok(residual <= 1e-8 * scale);
    assert.ok(AutoMovieGeometrySweep.fitSubdivisionLimit({ faces: CUBE, targets }).residual <= 1e-8 * scale);
  });
});

test("the limit surface needs quads and one target per vertex", () => {
  assert.throws(() => AutoMovieGeometrySweep.stencilSubdivisionLimit([[0, 1, 2]], 3));
  assert.throws(() => AutoMovieGeometrySweep.fitSubdivisionLimit({ faces: [[0, 1, 2, 3]], targets: [0, 0] }));
});
