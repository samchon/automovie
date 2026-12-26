import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IMassCourse } from "./IMassCourse";
import type { IMassWorld } from "./IMassWorld";
import { leanMass } from "./leanMass";
import { prepareLevelFrame } from "./prepareLevelFrame";

const ZERO = { x: 0, y: 0, z: 0 } as const;

function makeWorld(near: number = 1e-12): IMassWorld {
  return {
    frame: prepareLevelFrame({ x: 0, y: 1, z: 0 }),
    gravity: { x: 0, y: -9.81, z: 0 },
    fall: 9.81,
    tolerance: 1e-4,
    near,
    close: 1e-6,
  };
}

function makeCourse(inner: IAutoMovieStagedCurve): IMassCourse {
  return {
    stretches: [
      {
        source: {
          phase: 0,
          interval: { start: 0, end: 1 },
          mass: 70,
          applied: [],
          inner,
          contacts: [
            {
              at: {
                relation: 0,
                normal: { x: 0, y: 1, z: 0 },
                corners: [
                  { x: -0.2, y: 0, z: -0.2 },
                  { x: 0.2, y: 0, z: -0.2 },
                  { x: 0.2, y: 0, z: 0.2 },
                  { x: -0.2, y: 0, z: 0.2 },
                ],
                habit: null,
                friction: 0.8,
                most: null,
                pull: 0,
                share: null,
                force: null,
              },
              moves: null,
            },
          ],
        },
        begin: 0,
        end: 1,
        joins: [],
        pushes: [],
        holders: [],
        law: "borne",
      },
    ],
    start: { place: { x: 0, y: 1, z: 0 }, rate: ZERO },
    end: { place: { x: 0, y: 1, z: 0 }, rate: ZERO },
    wants: [],
    repeats: null,
    base: null,
  };
}

describe("leanMass analytical load parabola", (): void => {
  test("never blows up when inner angular momentum has a rate jump near a merged knot or a tiny knot span", (): void => {
    // Piece 0: [0, 0.5] constant rate 0;
    // Piece 1: [0.5, 0.5 + 5e-13] tiny piece dropped by listCuts (`<= near`) with jump in rate;
    // Piece 2: [0.5 + 5e-13, 0.5 + 1e-6] very short piece with moderate rate/curvature;
    // Piece 3: [0.5 + 1e-6, 1.0] smooth continuation.
    const inner: IAutoMovieStagedCurve = {
      kind: "place",
      width: 3,
      times: Float64Array.of(0, 0.5, 0.5 + 5e-13, 0.5 + 1e-6, 1.0),
      coefficients: Float64Array.of(
        // piece 0: L(u) = 0
        0, 0, 0, 0,
        0, 0, 0, 0,
        0, 0, 0, 0,
        // piece 1 (dropped by listCuts): sharp impulse jump in rate
        0, 20, 0, 0,
        0, 0, 0, 0,
        0, -15, 0, 0,
        // piece 2 (1e-6 s span): smooth cubic with modest rate & curvature
        0, 2, 1, 0.5,
        0, 0, 0, 0,
        0, -1.5, -0.5, 0.25,
        // piece 3: smooth continuation
        0, 2, 0, 0,
        0, 0, 0, 0,
        0, -1.5, 0, 0,
      ),
    };

    const leans = leanMass(makeCourse(inner), makeWorld(1e-12), () => []);
    assert.equal(leans.length, 1);
    const lean = leans[0];
    assert.ok(lean !== null && lean !== undefined);

    for (const second of [0, 0.25, 0.5, 0.5 + 5e-7, 0.5 + 1e-6, 0.75, 1.0]) {
      const point = lean.read(second, "right");
      assert.ok(
        Number.isFinite(point.place.x) &&
          Number.isFinite(point.place.z) &&
          Math.abs(point.place.x) < 1 &&
          Math.abs(point.place.z) < 1,
        `expected bounded CoM lean at ${second}s, got (${point.place.x}, ${point.place.z})`,
      );
    }
  });
});
