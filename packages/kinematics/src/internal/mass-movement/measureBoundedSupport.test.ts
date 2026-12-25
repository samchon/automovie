import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySparseQuadratic as Quadratic,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import type { IBearingQuestion } from "./IBearingQuestion";
import { measureBoundedSupport } from "./measureBoundedSupport";
import { prepareBearingReader } from "./prepareBearingReader";
import { prepareBoundedFeasibility } from "./prepareBoundedFeasibility";

describe("measureBoundedSupport optimization and certification guards", (): void => {
  test("prepares Quadratic once per search and certifies rotated hexagon support sides", (): void => {
    // Rotated asymmetric hexagon on y = 0 with vertices strictly between cardinal axes.
    const angles: readonly number[] = [0.25, 1.3, 2.2, 3.4, 4.5, 5.4];
    const radii: readonly number[] = [0.5, 0.7, 0.45, 0.65, 0.55, 0.6];
    const verts = angles.map((a, i) => ({
      x: radii[i]! * AutoMovieGeometryMath.cos(a),
      y: 0,
      z: radii[i]! * AutoMovieGeometryMath.sin(a),
    }));
    const question: IBearingQuestion = {
      contacts: [
        {
          relation: 0,
          corners: verts,
          habit: null,
          normal: { x: 0, y: 1, z: 0 },
          friction: 0.5,
          most: null,
          pull: 0,
          share: null,
          force: null,
        },
      ],
      force: { x: 0, y: 100, z: 0 },
      twist: 0,
      height: 0,
      near: 1e-4,
    };

    let prepareCalls: number = 0;
    let solveCalls: number = 0;
    const origPrepare = Quadratic.prepare.bind(Quadratic);
    const spy = vi.spyOn(Quadratic, "prepare").mockImplementation((args) => {
      ++prepareCalls;
      const prepared = origPrepare(args);
      return {
        solve: (req) => {
          ++solveCalls;
          if (solveCalls > 64)
            throw new Error(`unexpectedly many LP solves on hexagon: ${solveCalls}`);
          return prepared.solve(req);
        },
      };
    });

    try {
      const region = measureBoundedSupport(question, 1e-3);
      assert.ok(region !== undefined && region.bears === true);
      assert.equal(prepareCalls, 1, "Quadratic.prepare must run once per support search");
      assert.ok(solveCalls >= 4 && solveCalls <= 32, `expected bounded LP solves, got ${solveCalls}`);
      assert.ok(region.sides.length >= 6);
      for (const side of region.sides) {
        const norm: number = Math.hypot(side.x, side.z);
        assert.ok(Math.abs(norm - 1) <= 1e-9, `side normal must be unit length, got ${norm}`);
        const trueMax: number = Math.max(...verts.map((v) => side.x * v.x + side.z * v.z));
        assert.ok(
          Math.abs(side.most - trueMax) <= 2e-3,
          `side bound ${side.most} disagrees with true vertex max ${trueMax}`,
        );
        for (const corner of region.corners)
          assert.ok(side.x * corner.x + side.z * corner.z <= side.most + 2e-3);
      }
    } finally {
      spy.mockRestore();
    }
  });

  test("returns bears: false on infeasible contacts and undefined when LP stalls", (): void => {
    const baseQuestion: IBearingQuestion = {
      contacts: [
        {
          relation: 0,
          corners: [
            { x: -0.2, y: 0, z: -0.2 },
            { x: 0.2, y: 0, z: -0.2 },
            { x: 0.2, y: 0, z: 0.2 },
            { x: -0.2, y: 0, z: 0.2 },
          ],
          habit: null,
          normal: { x: 0, y: 1, z: 0 },
          friction: 0.5,
          most: null,
          pull: 0,
          share: null,
          force: null,
        },
      ],
      // Upward force with pull = 0 is infeasible on a downward-only floor contact.
      force: { x: 0, y: -100, z: 0 },
      twist: 0,
      height: 0,
      near: 1e-4,
    };
    const infeasible = measureBoundedSupport(baseQuestion, 1e-3);
    assert.ok(infeasible !== undefined && infeasible.bears === false);

    // Mock stalled LP to confirm immediate undefined return without runaway rounds.
    const spy = vi.spyOn(Quadratic, "prepare").mockImplementation(() => ({
      solve: () => ({
        success: false,
        value: null,
        errors: [],
      }),
    }));
    try {
      const stalled = measureBoundedSupport({ ...baseQuestion, force: { x: 0, y: 100, z: 0 } }, 1e-3);
      assert.equal(stalled, undefined);
    } finally {
      spy.mockRestore();
    }
  });

  test("prepareBearingReader uses 0-LP plain-subset certificate, 1-LP reused feasibility, and exact negative fallback", (): void => {
    const gravity = { x: 0, y: -9.81, z: 0 };
    const weight = { force: { x: 0, y: 200, z: 0 }, moment: { x: 0, y: 0, z: 0 } };
    const standContact = {
      relation: 0,
      corners: [
        { x: -0.1, y: 0, z: -0.1 },
        { x: 0.1, y: 0, z: -0.1 },
        { x: 0.1, y: 0, z: 0.1 },
        { x: -0.1, y: 0, z: 0.1 },
      ],
      habit: null,
      normal: { x: 0, y: 1, z: 0 },
      friction: 0.8,
      most: null,
      pull: 0,
      share: null,
      force: null,
    };
    const slideAt = (x: number) => ({
      relation: 1,
      corners: [{ x, y: 0, z: 0 }],
      habit: null,
      normal: { x: 0, y: 1, z: 0 },
      friction: 0.9,
      most: null,
      pull: 0,
      share: null,
      force: null,
      slides: { against: { x: -1, y: 0, z: 0 }, friction: 0.9 },
    });

    let prepareCalls: number = 0;
    let solveCalls: number = 0;
    const origPrepare = Quadratic.prepare.bind(Quadratic);
    const spy = vi.spyOn(Quadratic, "prepare").mockImplementation((args) => {
      ++prepareCalls;
      const prepared = origPrepare(args);
      return {
        solve: (req) => {
          ++solveCalls;
          return prepared.solve(req);
        },
      };
    });

    try {
      const testFeasible = prepareBoundedFeasibility();
      // 1. Inside plain subset [-0.1, 0.1]^2: 0 LP solves!
      const readerInside = prepareBearingReader([standContact, slideAt(0.4)], gravity, 5e-4, testFeasible);
      const inside = readerInside.read(weight, { x: 0.05, y: 0.5, z: 0 }, false);
      assert.equal(inside.success, true);
      assert.ok(inside.value >= 0);
      assert.equal(prepareCalls, 0);
      assert.equal(solveCalls, 0);

      // 2. Outside plain subset but borne with sliding contact across 8 moving positions:
      // 1 Quadratic.prepare total and exactly 1 LP solve per position.
      for (let i: number = 0; i < 8; ++i) {
        const reader = prepareBearingReader([standContact, slideAt(0.4 + 0.03 * i)], gravity, 5e-4, testFeasible);
        const ok = reader.read(weight, { x: 0.2 + 0.01 * i, y: 0.5, z: 0 }, false);
        assert.equal(ok.success, true);
        assert.ok(ok.value >= 0);
      }
      assert.equal(prepareCalls, 1, "moving sliding contact must reuse Quadratic.prepare pattern");
      assert.equal(solveCalls, 8, "each feasible point must require only 1 feasibility LP solve");

      // 3. Clearly outside full support: falls back to exact negative reserve matching exact=true.
      const readerOut = prepareBearingReader([standContact, slideAt(0.5)], gravity, 5e-4, testFeasible);
      const nonExactOut = readerOut.read(weight, { x: 1.0, y: 0.5, z: 0 }, false);
      const exactOut = readerOut.read(weight, { x: 1.0, y: 0.5, z: 0 }, true);
      assert.equal(nonExactOut.success, true);
      assert.equal(exactOut.success, true);
      assert.ok(nonExactOut.value < -0.5);
      assert.ok(Math.abs(nonExactOut.value - exactOut.value) <= 1e-12);
    } finally {
      spy.mockRestore();
    }
  });
});
