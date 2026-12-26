import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySparseQuadratic as Quadratic,
} from "@automovie/geometry";
import { AutoMoviePhysicsBalance as Balance } from "@automovie/physics";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IBearingQuestion } from "./IBearingQuestion";
import { measureBoundedSupport } from "./measureBoundedSupport";
import { prepareBearingReader } from "./prepareBearingReader";
import { prepareBoundedFeasibility } from "./prepareBoundedFeasibility";

describe("measureBoundedSupport optimization and certification guards", (): void => {
  test("prepares Quadratic once per search, indexes exact directions including -0, and certifies rotated hexagon support sides", (): void => {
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
    const seenDirs: Set<string> = new Set();
    const origPrepare = Quadratic.prepare.bind(Quadratic);
    const spy = vi.spyOn(Quadratic, "prepare").mockImplementation((args) => {
      ++prepareCalls;
      const prepared = origPrepare(args);
      return {
        solve: (req) => {
          ++solveCalls;
          const dx: number = -req.linear[0]!;
          const dz: number = -req.linear[1]!;
          const dirKey: string = `${Object.is(dx, -0) ? "-0" : String(dx)},${Object.is(dz, -0) ? "-0" : String(dz)}`;
          assert.equal(
            seenDirs.has(dirKey),
            false,
            `duplicate LP solve for exact direction ${dirKey}`,
          );
          seenDirs.add(dirKey);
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
      assert.equal(solveCalls, seenDirs.size, "one LP solve per distinct exact direction");
      assert.ok(region.sides.length >= 6);
      for (const side of region.sides) {
        const norm: number = AutoMovieGeometryMath.hypot(side.x, side.z);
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

  test("prepareBearingReader uses 0-LP plain-subset certificate, 1-LP reused feasibility, and exact negative fallback matching independent exact readers", (): void => {
    const gravity = { x: 0, y: -9.81, z: 0 };
    const weight = { force: { x: 0, y: 200, z: 0 }, moment: { x: 0, y: 0, z: 0 } };
    const standContact: AutoMovieKinematicsMassSupport.IContact = {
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
    const slideAt = (x: number): AutoMovieKinematicsMassSupport.IContact => ({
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
      assert.equal(solveCalls, 1, "first point solves via Clarabel and subsequent same-pattern interior points certify via 5-check active-set warm start");

      // 3. Clearly outside full support: falls back to exact negative reserve matching an independent fresh exact reader.
      const readerOut = prepareBearingReader([standContact, slideAt(0.5)], gravity, 5e-4, testFeasible);
      const freshExact = prepareBearingReader([standContact, slideAt(0.5)], gravity, 5e-4);
      const nonExactOut = readerOut.read(weight, { x: 1.0, y: 0.5, z: 0 }, false);
      const exactOut = freshExact.read(weight, { x: 1.0, y: 0.5, z: 0 }, true);
      assert.equal(nonExactOut.success, true);
      assert.equal(exactOut.success, true);
      assert.ok(nonExactOut.value < -0.5);
      // Rank #1 projects onto the bounded support region in 1 QP (1e-9 Clarabel tolerance)
      // instead of outlining with directional LPs, matching the independent exact outline to 1e-9.
      assert.ok(
        Math.abs(nonExactOut.value - exactOut.value) <= 1e-9,
        `nonExactOut=${nonExactOut.value}, exactOut=${exactOut.value}, diff=${Math.abs(nonExactOut.value - exactOut.value)}`,
      );
    } finally {
      spy.mockRestore();
    }
  });

  test("multilevel chair+floor fixture uses 0-LP per-level subsets, 1-LP multilevel feasibility, 0 outline solves when nonnegative, and avoids witness work", (): void => {
    const gravity = { x: 0, y: -9.81, z: 0 };
    const floorContact: AutoMovieKinematicsMassSupport.IContact = {
      relation: 0,
      corners: [
        { x: -0.15, y: 0, z: -0.15 },
        { x: 0.15, y: 0, z: -0.15 },
        { x: 0.15, y: 0, z: 0.15 },
        { x: -0.15, y: 0, z: 0.15 },
      ],
      habit: null,
      normal: { x: 0, y: 1, z: 0 },
      friction: 0.8,
      most: null,
      pull: 0,
      share: null,
      force: null,
    };
    const chairContact: AutoMovieKinematicsMassSupport.IContact = {
      relation: 1,
      corners: [
        { x: 0.4, y: 0.45, z: -0.15 },
        { x: 0.7, y: 0.45, z: -0.15 },
        { x: 0.7, y: 0.45, z: 0.15 },
        { x: 0.4, y: 0.45, z: 0.15 },
      ],
      habit: null,
      normal: { x: 0, y: 1, z: 0 },
      friction: 0.8,
      most: null,
      pull: 0,
      share: null,
      force: null,
    };
    const weight = { force: { x: 0, y: 700, z: 0 }, moment: { x: 0, y: 0, z: 0 } };

    let outlineCalls: number = 0;
    let witnessCalls: number = 0;
    let lpSolves: number = 0;
    const outline = vi.spyOn(Balance, "prepareSupportOutline");
    const origRegion = Balance.prepareSupportRegion.bind(Balance);
    const regionSpy = vi.spyOn(Balance, "prepareSupportRegion").mockImplementation((args) => {
      ++outlineCalls;
      const fn = origRegion(args);
      return (force, twist) => {
        const res = fn(force, twist);
        if (!res.success) return res;
        return {
          ...res,
          corners: res.corners.map((corner) => ({
            ...corner,
            forces: () => {
              ++witnessCalls;
              return corner.forces();
            },
          })),
        };
      };
    });
    const origPrepare = Quadratic.prepare.bind(Quadratic);
    const lpSpy = vi.spyOn(Quadratic, "prepare").mockImplementation((args) => {
      const prepared = origPrepare(args);
      return {
        solve: (req) => {
          ++lpSolves;
          return prepared.solve(req);
        },
      };
    });

    try {
      const testFeasible = prepareBoundedFeasibility();
      const reader = prepareBearingReader([floorContact, chairContact], gravity, 1e-3, testFeasible);

      // 1. Over floor alone (x = 0): 0 LP solves, 0 outline solves!
      const onFloor = reader.read(weight, { x: 0, y: 0.8, z: 0 }, false);
      assert.equal(onFloor.success, true);
      assert.ok(onFloor.value >= 0);
      assert.equal(lpSolves, 0);
      assert.equal(outlineCalls, 0);
      assert.equal(outline.mock.calls.length, 0);

      // 2. Over chair alone (x = 0.55): 0 LP solves, 0 outline solves!
      const onChair = reader.read(weight, { x: 0.55, y: 0.8, z: 0 }, false);
      assert.equal(onChair.success, true);
      assert.ok(onChair.value >= 0);
      assert.equal(lpSolves, 0);
      assert.equal(outlineCalls, 0);
      assert.equal(outline.mock.calls.length, 0);

      // 3. Between floor and chair (x = 0.275, requires BOTH levels): 0 LP solves via constructive multi-level witness, 0 outline solves!
      const bridged = reader.read(weight, { x: 0.275, y: 0.8, z: 0 }, false);
      assert.equal(bridged.success, true);
      assert.ok(bridged.value >= 0);
      assert.equal(lpSolves, 0);
      assert.equal(outlineCalls, 0);
      assert.equal(outline.mock.calls.length, 0);

      // 3b. High yaw twist (135 N*m, above the per-level couple witness cap of ~119 N*m,
      // feasible via inter-level friction couple): 1 LP solve on entry, 0 outline solves,
      // then 0 extra LPs on neighboring interior shift via 6x6 Gram warm start!
      const coupled = reader.read(
        { force: weight.force, moment: { x: 0, y: 135, z: 0 } },
        { x: 0.275, y: 0.8, z: 0 },
        false,
      );
      assert.equal(coupled.success, true);
      assert.ok(coupled.value >= 0);
      assert.equal(lpSolves, 1);
      assert.equal(outlineCalls, 0);
      assert.equal(outline.mock.calls.length, 0);
      const coupledNext = reader.read(
        { force: weight.force, moment: { x: 0, y: 133, z: 0 } },
        { x: 0.27, y: 0.8, z: 0.005 },
        false,
      );
      assert.equal(coupledNext.success, true);
      assert.ok(coupledNext.value >= 0);
      assert.equal(lpSolves, 1);
      assert.equal(outlineCalls, 0);
      assert.equal(outline.mock.calls.length, 0);

      // 4. Outside the support of all levels (x = 1.2): the nearest place alone tells the miss, without any outline.
      const outSign = reader.read(weight, { x: 1.2, y: 0.8, z: 0 }, false);
      assert.equal(outline.mock.calls.length, 0);
      const freshReader = prepareBearingReader([floorContact, chairContact], gravity, 1e-3);
      const outExact = freshReader.read(weight, { x: 1.2, y: 0.8, z: 0 }, true);
      assert.equal(outSign.success, true);
      assert.equal(outExact.success, true);
      assert.ok(outSign.value < -0.4);
      // Each tells the distance to within the tolerance of the question, by its own method.
      assert.ok(Math.abs(outSign.value - outExact.value) <= 1e-3);
      assert.equal(outline.mock.calls.length, 1);
      assert.equal(outlineCalls, 0);
      assert.equal(witnessCalls, 0, "prepareBearingReader must never extract unused corner witnesses");

      // 5. Full MassSupport.measure still computes exact binding witnesses and loads!
      const fullSupport = AutoMovieKinematicsMassSupport.measure({
        mass: 700 / 9.81,
        gravity,
        centre: { x: 0.275, y: 0.8, z: 0 },
        acceleration: { x: 0, y: 0, z: 0 },
        turning: { x: 0, y: 0, z: 0 },
        force: { x: 0, y: 0, z: 0 },
        moment: { x: 0, y: 0, z: 0 },
        contacts: [floorContact, chairContact],
        tolerance: 1e-3,
        loads: true,
      });
      assert.equal(fullSupport.success, true);
      assert.ok(fullSupport.value.reserve > 0);
      assert.ok(fullSupport.value.loads !== null && fullSupport.value.loads.length === 2);
      assert.ok(fullSupport.value.binding.length >= 1);
      assert.ok(witnessCalls > 0, "full MassSupport.measure must retain corner witnesses for binding");
    } finally {
      outline.mockRestore();
      regionSpy.mockRestore();
      lpSpy.mockRestore();
    }
  });

  test("Round 2 P1 #7: cachedAsk keys on askNear in both orders and matches fresh exact readers across value and A/B/A sparsity changes", (): void => {
    const gravity = { x: 0, y: -9.81, z: 0 };
    const squareContact: AutoMovieKinematicsMassSupport.IContact = {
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
      most: 400,
      pull: 0,
      share: null,
      force: null,
    };
    const push = { force: { x: 0, y: 200, z: 0 }, moment: { x: 0, y: 0, z: 0 } };
    const farAbout = { x: 1e14, y: 0.5, z: 0 };
    const nearAbout = { x: 0, y: 0.5, z: 0 };

    const freshFar = prepareBearingReader([squareContact], gravity, 1e-4).read(push, farAbout, true);
    const freshNear = prepareBearingReader([squareContact], gravity, 1e-4).read(push, nearAbout, true);
    assert.equal(freshFar.success, true);
    assert.equal(freshNear.success, true);
    assert.ok(Math.abs(freshNear.value - 0.1) <= 1e-9, `expected fresh near reserve +0.1, got ${freshNear.value}`);

    // Order 1: far then near on same reader must match fresh near (+0.1), NOT negative from collapsed hull!
    const readerFarFirst = prepareBearingReader([squareContact], gravity, 1e-4);
    const r1Far = readerFarFirst.read(push, farAbout, true);
    const r1Near = readerFarFirst.read(push, nearAbout, true);
    assert.equal(r1Far.success, true);
    assert.equal(r1Near.success, true);
    assert.equal(r1Far.value, freshFar.value);
    assert.equal(r1Near.value, freshNear.value);

    // Order 2: near then far on same reader must also match fresh in both queries!
    const readerNearFirst = prepareBearingReader([squareContact], gravity, 1e-4);
    const r2Near = readerNearFirst.read(push, nearAbout, true);
    const r2Far = readerNearFirst.read(push, farAbout, true);
    assert.equal(r2Near.success, true);
    assert.equal(r2Far.success, true);
    assert.equal(r2Near.value, freshNear.value);
    assert.equal(r2Far.value, freshFar.value);

    // Feasibility pattern reuse across same sparsity with different numerical values + A/B/A sparsity switch.
    const testFeasible = prepareBoundedFeasibility();
    const contactA1: AutoMovieKinematicsMassSupport.IContact = { ...squareContact, most: 300 };
    const contactA2: AutoMovieKinematicsMassSupport.IContact = { ...squareContact, most: 150 };
    const contactB: AutoMovieKinematicsMassSupport.IContact = {
      ...squareContact,
      corners: [
        { x: -0.1, y: 0, z: -0.1 },
        { x: 0.1, y: 0, z: -0.1 },
        { x: 0.1, y: 0, z: 0.1 },
      ],
      most: 300,
    };
    for (const [label, list] of [
      ["A1 (feasible)", [contactA1]],
      ["A2 (infeasible most=150 < 200)", [contactA2]],
      ["B (3-corner sparsity)", [contactB]],
      ["A1 again", [contactA1]],
    ] as const) {
      const reused = prepareBearingReader(list, gravity, 1e-4, testFeasible).read(push, nearAbout, false);
      const independent = prepareBearingReader(list, gravity, 1e-4).read(push, nearAbout, true);
      assert.equal(reused.success, true, label);
      assert.equal(independent.success, true, label);
      assert.equal(reused.value >= 0, independent.value >= 0, label);
      if (independent.value === -Infinity)
        assert.equal(reused.value, -Infinity, label);
      else if (independent.value < 0)
        assert.ok(Math.abs(reused.value - independent.value) <= 1e-12, label);
    }
  });
});
