import {
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { solveMassLean } from "./solveMassLean";

describe("Closed-form cyclic DCM mass lean solver", (): void => {
  test("closes a rotated and shifted cyclic gait in 1 pass to machine precision", (): void => {
    const theta: number = Math.PI / 6;
    const c: number = AutoMovieGeometryMath.cos(theta);
    const s: number = AutoMovieGeometryMath.sin(theta);
    const turn = ({ x, y, z }: { x: number; y: number; z: number }) => ({
      x: c * x - s * z,
      y,
      z: s * x + c * z,
    });
    const back = ({ x, y, z }: { x: number; y: number; z: number }) => ({
      x: c * x + s * z,
      y,
      z: -s * x + c * z,
    });
    const shift = { x: 0.6, y: 0, z: 0.2 };
    const pieces = [
      {
        seconds: 0.4,
        speed: 3.1,
        kept: 1,
        shift: { x: 0, y: 0, z: 0 },
        load: [
          { x: 0.1, y: 0, z: 0.05 },
          { x: 0.2, y: 0, z: 0 },
          { x: 0, y: 0, z: 0 },
        ],
      },
      {
        seconds: 0.1,
        speed: 3.1,
        kept: 1,
        shift: { x: 0, y: 0, z: 0 },
        load: null,
      },
      {
        seconds: 0.4,
        speed: 3.1,
        kept: 1,
        shift: { x: 0, y: 0, z: 0 },
        load: [
          { x: 0.45, y: 0, z: -0.05 },
          { x: 0.1, y: 0, z: 0.1 },
          { x: 0, y: 0, z: 0 },
        ],
      },
    ] as const;

    const written = solveMassLean(
      pieces,
      { x: 0, y: 0, z: 0 },
      { x: 0.5, y: 0, z: 0 },
      { turn, back, shift },
      1e-9,
    );
    const start = written[0]!(0);
    const end = written[2]!(0.4);
    const expectedEndPlace = V.add(turn(start.place), shift);
    const expectedEndRate = turn(start.rate);
    assert.ok(V.distance(end.place, expectedEndPlace) < 1e-9, `place closure miss: ${V.distance(end.place, expectedEndPlace)}`);
    assert.ok(V.distance(end.rate, expectedEndRate) < 1e-9, `rate closure miss: ${V.distance(end.rate, expectedEndRate)}`);
  });
});
