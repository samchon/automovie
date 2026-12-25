import {
  AutoMovieGeometrySparseQuadratic as Quadratic,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { describe, test, vi } from "vitest";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import type { IBearingQuestion } from "./IBearingQuestion";
import { measureBoundedSupport } from "./measureBoundedSupport";
import { measureFlatSupport } from "./measureFlatSupport";
import { measureRegionReserve } from "./measureRegionReserve";
import { prepareBearingReader } from "./prepareBearingReader";
import { prepareBoundedSupportSolver } from "./prepareBoundedSupportSolver";

describe("Phase 2 mass-movement solver upgrades: multi-level vertical flat support and 5-check active-set QP", (): void => {
  test("multi-level parallel vertical frictionless/no-pull/zero-twist contacts use 0-LP outlineSharedLoad matching measureBoundedSupport, and fall back on friction/sliding/pull/tilt/contradiction", (): void => {
    const lowFloor: AutoMovieKinematicsMassSupport.IContact = {
      relation: 0,
      corners: [
        { x: -0.4, y: 0, z: -0.2 },
        { x: 0.0, y: 0, z: -0.2 },
        { x: 0.0, y: 0, z: 0.2 },
        { x: -0.4, y: 0, z: 0.2 },
      ],
      habit: null,
      normal: { x: 0, y: 1, z: 0 },
      friction: 0,
      most: 120,
      pull: 0,
      share: null,
      force: null,
    };
    const highStep: AutoMovieKinematicsMassSupport.IContact = {
      relation: 1,
      corners: [
        { x: 0.2, y: 0.5, z: -0.2 },
        { x: 0.6, y: 0.5, z: -0.2 },
        { x: 0.6, y: 0.5, z: 0.2 },
        { x: 0.2, y: 0.5, z: 0.2 },
      ],
      habit: null,
      normal: { x: 0, y: 1, z: 0 },
      friction: 0,
      most: 120,
      pull: 0,
      share: null,
      force: null,
    };
    const question: IBearingQuestion = {
      contacts: [lowFloor, highStep],
      force: { x: 0, y: 200, z: 0 },
      twist: 0,
      height: 0.8,
      near: 1e-6,
    };

    // 1. Multi-level vertical frictionless capped support uses 0 LPs and matches measureBoundedSupport exactly.
    let lpCalls: number = 0;
    const origPrepare = Quadratic.prepare.bind(Quadratic);
    const spy = vi.spyOn(Quadratic, "prepare").mockImplementation((args) => {
      const prepared = origPrepare(args);
      return {
        solve: (req) => {
          ++lpCalls;
          return prepared.solve(req);
        },
      };
    });
    let flatRegion;
    try {
      flatRegion = measureFlatSupport(question);
      assert.equal(lpCalls, 0, "multi-level vertical frictionless outline must execute 0 LPs");
      assert.ok(flatRegion !== undefined && flatRegion.bears === true);

      // Also verify prepareBearingReader uses 0 LPs on this multi-level frictionless vertical load.
      const reader = prepareBearingReader(
        [lowFloor, highStep],
        { x: 0, y: -9.81, z: 0 },
        1e-4,
      );
      const resIn = reader.read(
        { force: { x: 0, y: 200, z: 0 }, moment: { x: 0, y: 0, z: 0 } },
        { x: 0.1, y: 0.8, z: 0 },
        true,
      );
      const resOut = reader.read(
        { force: { x: 0, y: 200, z: 0 }, moment: { x: 0, y: 0, z: 0 } },
        { x: 0.9, y: 0.8, z: 0 },
        true,
      );
      assert.equal(resIn.success, true);
      assert.equal(resOut.success, true);
      assert.equal(lpCalls, 0, "prepareBearingReader must execute 0 LPs via multi-level measureFlatSupport");
      assert.ok(resIn.value > 0);
      assert.ok(resOut.value < 0);
    } finally {
      spy.mockRestore();
    }

    // Exact parity against measureBoundedSupport across interior, boundary, and exterior test points.
    const refRegion = measureBoundedSupport(question, 1e-6, false);
    assert.ok(refRegion !== undefined && refRegion.bears === true);
    for (const pt of [
      { x: 0.1, z: 0 },
      { x: -0.1, z: 0.1 },
      { x: 0.4, z: 0 },
      { x: -0.3, z: 0 },
      { x: 0.9, z: 0.3 },
      { x: -0.8, z: -0.4 },
    ]) {
      const rFlat: number = measureRegionReserve(flatRegion!, pt, 1e-6).reserve;
      const rRef: number = measureRegionReserve(refRegion, pt, 1e-6).reserve;
      assert.ok(
        Math.abs(rFlat - rRef) <= 1e-6,
        `point (${pt.x}, ${pt.z}): flat=${rFlat} vs bounded=${rRef}`,
      );
    }

    // 2. Multi-level contacts with friction > 0 MUST fall back (opposite horizontal friction at different heights creates a couple!).
    const frictionalLow: AutoMovieKinematicsMassSupport.IContact = {
      ...lowFloor,
      friction: 0.8,
      most: null,
    };
    const frictionalHigh: AutoMovieKinematicsMassSupport.IContact = {
      ...highStep,
      friction: 0.8,
      most: null,
    };
    assert.equal(
      measureFlatSupport({
        ...question,
        contacts: [frictionalLow, frictionalHigh],
      }),
      undefined,
      "multi-level frictional contacts must fall back to 3D solver",
    );

    // 3. Sliding, pull > 0, passes, non-vertical normal, horizontal force lean, twist, and conflicting caps MUST fall back.
    assert.equal(
      measureFlatSupport({
        ...question,
        contacts: [
          lowFloor,
          {
            ...highStep,
            slides: { against: { x: -1, y: 0, z: 0 }, friction: 0.3 },
          },
        ],
      }),
      undefined,
    );
    assert.equal(
      measureFlatSupport({
        ...question,
        contacts: [lowFloor, { ...highStep, pull: 25 }],
      }),
      undefined,
    );
    assert.equal(
      measureFlatSupport({
        ...question,
        contacts: [
          lowFloor,
          {
            ...highStep,
            passes: { along: { x: 0, y: 1, z: 0 }, least: 0, most: 120 },
          },
        ],
      }),
      undefined,
    );
    const tiltedNormal = V.normalize({ x: 0.2, y: 0.98, z: 0 });
    assert.equal(
      measureFlatSupport({
        ...question,
        contacts: [
          { ...lowFloor, normal: tiltedNormal },
          { ...highStep, normal: tiltedNormal },
        ],
        force: V.scale(tiltedNormal, 200),
      }),
      undefined,
    );
    assert.equal(
      measureFlatSupport({
        ...question,
        force: { x: 10, y: 200, z: 0 },
      }),
      undefined,
    );
    assert.equal(
      measureFlatSupport({
        ...question,
        twist: 5,
      }),
      undefined,
    );
    assert.equal(
      measureFlatSupport({
        ...question,
        contacts: [lowFloor, { ...highStep, force: 150, most: 100 }],
      }),
      undefined,
    );
  });

  test("5-check active-set QP certifies repeated interior and same-face exterior projections with 0 extra Clarabel solves, and falls back deterministically on face transitions", (): void => {
    // Limited frictional contact (forces bounded projection path rather than flat support).
    const cappedMulti: readonly AutoMovieKinematicsMassSupport.IContact[] = [
      {
        relation: 0,
        corners: [
          { x: -0.4, y: 0, z: -0.3 },
          { x: 0.1, y: 0, z: -0.3 },
          { x: 0.1, y: 0, z: 0.3 },
          { x: -0.4, y: 0, z: 0.3 },
        ],
        habit: null,
        normal: { x: 0, y: 1, z: 0 },
        friction: 0,
        most: 150,
        pull: 0,
        share: null,
        force: null,
        passes: { along: { x: 0, y: 1, z: 0 }, least: 0, most: 150 },
      },
      {
        relation: 1,
        corners: [
          { x: 0.2, y: 0.4, z: -0.3 },
          { x: 0.6, y: 0.4, z: -0.3 },
          { x: 0.6, y: 0.4, z: 0.3 },
          { x: 0.2, y: 0.4, z: 0.3 },
        ],
        habit: null,
        normal: { x: 0, y: 1, z: 0 },
        friction: 0,
        most: 150,
        pull: 0,
        share: null,
        force: null,
        passes: { along: { x: 0, y: 1, z: 0 }, least: 0, most: 150 },
      },
    ];
    const question: IBearingQuestion = {
      contacts: cappedMulti,
      force: { x: 0, y: 200, z: 0 },
      twist: 0,
      height: 0.8,
      near: 1e-6,
    };

    const refRegion = measureBoundedSupport(question, 1e-6, false);
    assert.ok(refRegion !== undefined && refRegion.bears === true);

    let clarabelSolves: number = 0;
    const origPrepare = Quadratic.prepare.bind(Quadratic);
    const spy = vi.spyOn(Quadratic, "prepare").mockImplementation((args) => {
      const prepared = origPrepare(args);
      return {
        solve: (req) => {
          ++clarabelSolves;
          return prepared.solve(req);
        },
      };
    });

    try {
      const solver = prepareBoundedSupportSolver();

      // 1. 10 consecutive interior points -> 1 cold Clarabel solve + 9 certified active-set hits!
      clarabelSolves = 0;
      for (let i: number = 0; i < 10; ++i) {
        const pt = { x: -0.05 + 0.02 * i, z: -0.08 + 0.015 * i };
        const proj = solver.project(question, pt);
        assert.equal(proj.type, "certified");
        assert.equal(proj.reserve, 0);
        const ref = measureRegionReserve(refRegion, pt, 1e-6).reserve;
        assert.ok(ref >= -1e-6, `expected interior point ${i} to have ref >= 0, got ${ref}`);
      }
      assert.equal(
        clarabelSolves,
        1,
        `expected 1 cold Clarabel solve + 9 active-set interior hits, got ${clarabelSolves}`,
      );

      // 2. Transition to +x exterior face and slide along it for 10 steps -> 1 Clarabel solve + 9 active-set hits!
      clarabelSolves = 0;
      for (let i: number = 0; i < 10; ++i) {
        const pt = { x: 1.2 + 0.05 * i, z: -0.1 + 0.02 * i };
        const proj = solver.project(question, pt);
        assert.equal(proj.type, "certified");
        const ref = measureRegionReserve(refRegion, pt, 1e-6).reserve;
        assert.ok(
          Math.abs(proj.reserve - ref) <= 1e-6,
          `exterior +x step ${i}: active=${proj.reserve} vs ref=${ref}`,
        );
      }
      assert.equal(
        clarabelSolves,
        1,
        `expected 1 Clarabel solve on +x face entry + 9 active-set exterior hits, got ${clarabelSolves}`,
      );

      // 3. Transition to +z exterior face -> fails active-set check, falls back to Clarabel once, then hits!
      clarabelSolves = 0;
      for (let i: number = 0; i < 5; ++i) {
        const pt = { x: 0.05 + 0.02 * i, z: 1.0 + 0.05 * i };
        const proj = solver.project(question, pt);
        assert.equal(proj.type, "certified");
        const ref = measureRegionReserve(refRegion, pt, 1e-6).reserve;
        assert.ok(
          Math.abs(proj.reserve - ref) <= 1e-6,
          `exterior +z step ${i}: active=${proj.reserve} vs ref=${ref}`,
        );
      }
      assert.equal(
        clarabelSolves,
        1,
        `expected 1 Clarabel fallback on active-side change + 4 active-set hits, got ${clarabelSolves}`,
      );

      // 4. Separate solver preparation shares zero cross-preparation state.
      clarabelSolves = 0;
      const solver2 = prepareBoundedSupportSolver();
      const freshProj = solver2.project(question, { x: 0.05, z: 1.0 });
      assert.equal(freshProj.type, "certified");
      assert.equal(clarabelSolves, 1);
    } finally {
      spy.mockRestore();
    }
  });

  test("active-set QP preserves exact parity and deterministic fallback across multilevel frictional, sliding, capped/pulled, rank-deficient collinear, grazing, and contradictory cases", (): void => {
    const cases: readonly {
      readonly name: string;
      readonly question: IBearingQuestion;
      readonly points: readonly { readonly x: number; readonly z: number }[];
      readonly expectEmpty?: boolean;
    }[] = [
      {
        name: "multilevel frictional with caps",
        question: {
          contacts: [
            {
              relation: 0,
              corners: [
                { x: -0.3, y: 0, z: -0.2 },
                { x: 0.1, y: 0, z: -0.2 },
                { x: 0.1, y: 0, z: 0.2 },
                { x: -0.3, y: 0, z: 0.2 },
              ],
              habit: null,
              normal: { x: 0, y: 1, z: 0 },
              friction: 0.6,
              most: 150,
              pull: 0,
              share: null,
              force: null,
            },
            {
              relation: 1,
              corners: [
                { x: 0.2, y: 0.5, z: -0.2 },
                { x: 0.5, y: 0.5, z: -0.2 },
                { x: 0.5, y: 0.5, z: 0.2 },
                { x: 0.2, y: 0.5, z: 0.2 },
              ],
              habit: null,
              normal: { x: 0, y: 1, z: 0 },
              friction: 0.6,
              most: 150,
              pull: 0,
              share: null,
              force: null,
            },
          ],
          force: { x: 15, y: 200, z: -10 },
          twist: 0,
          height: 0.7,
          near: 1e-6,
        },
        points: [
          { x: 0.1, z: 0 },
          { x: 0.15, z: 0.02 },
          { x: 1.3, z: 0 },
          { x: 1.4, z: 0.05 },
          { x: -1.1, z: -0.2 },
        ],
      },
      {
        name: "sliding + capped contact",
        question: {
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
              friction: 0.8,
              most: 180,
              pull: 0,
              share: null,
              force: null,
            },
            {
              relation: 1,
              corners: [{ x: 0.5, y: 0, z: 0 }],
              habit: null,
              normal: { x: 0, y: 1, z: 0 },
              friction: 0.5,
              most: 120,
              pull: 0,
              share: null,
              force: null,
              slides: { against: { x: -1, y: 0, z: 0 }, friction: 0.4 },
            },
          ],
          force: { x: 0, y: 200, z: 0 },
          twist: 0,
          height: 0.5,
          near: 1e-6,
        },
        points: [
          { x: 0.1, z: 0 },
          { x: 0.15, z: 0.01 },
          { x: 1.1, z: 0 },
          { x: 1.2, z: 0.05 },
        ],
      },
      {
        name: "capped with finite pull",
        question: {
          contacts: [
            {
              relation: 0,
              corners: [
                { x: -0.3, y: 0, z: -0.3 },
                { x: 0.3, y: 0, z: -0.3 },
                { x: 0.3, y: 0, z: 0.3 },
                { x: -0.3, y: 0, z: 0.3 },
              ],
              habit: null,
              normal: { x: 0, y: 1, z: 0 },
              friction: 0,
              most: 250,
              pull: 40,
              share: null,
              force: null,
            },
          ],
          force: { x: 0, y: 150, z: 0 },
          twist: 0,
          height: 0.5,
          near: 1e-6,
        },
        points: [
          { x: 0, z: 0 },
          { x: 0.1, z: 0.1 },
          { x: 1.0, z: 0 },
          { x: 1.1, z: 0.05 },
        ],
      },
      {
        name: "rank-deficient collinear corners along +x edge",
        question: {
          contacts: [
            {
              relation: 0,
              corners: [
                { x: -0.5, y: 0, z: -0.5 },
                { x: 0.5, y: 0, z: -0.5 },
                { x: 0.5, y: 0, z: -0.1 },
                { x: 0.5, y: 0, z: 0.2 },
                { x: 0.5, y: 0, z: 0.5 },
                { x: -0.5, y: 0, z: 0.5 },
              ],
              habit: null,
              normal: { x: 0, y: 1, z: 0 },
              friction: 0,
              most: 300,
              pull: 0,
              share: null,
              force: null,
              passes: { along: { x: 0, y: 1, z: 0 }, least: 0, most: 300 },
            },
          ],
          force: { x: 0, y: 200, z: 0 },
          twist: 0,
          height: 0.5,
          near: 1e-6,
        },
        points: [
          { x: 1.5, z: 0 },
          { x: 1.6, z: 0.05 },
          { x: 1.7, z: -0.05 },
          { x: 0, z: 0 },
          { x: 0.05, z: 0.05 },
        ],
      },
      {
        name: "contradictory caps (infeasible)",
        question: {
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
              most: 50,
              pull: 0,
              share: null,
              force: null,
            },
          ],
          force: { x: 0, y: 200, z: 0 },
          twist: 0,
          height: 0.5,
          near: 1e-6,
        },
        points: [
          { x: 0, z: 0 },
          { x: 1, z: 0 },
        ],
        expectEmpty: true,
      },
    ];

    for (const { name, question, points, expectEmpty } of cases) {
      const solver = prepareBoundedSupportSolver();
      const refRegion = measureBoundedSupport(question, 1e-6, false);
      assert.ok(refRegion !== undefined, `${name}: reference outline failed`);
      if (expectEmpty) {
        assert.equal(refRegion.bears, false, `${name}: expected infeasible`);
        for (const pt of points) {
          const proj = solver.project(question, pt);
          assert.equal(proj.type, "empty", `${name}: expected empty projection`);
        }
        continue;
      }
      assert.equal(refRegion.bears, true, `${name}: expected feasible`);
      for (const pt of points) {
        const proj = solver.project(question, pt);
        const refReserve: number = measureRegionReserve(refRegion, pt, 1e-6).reserve;
        assert.equal(proj.type, "certified", `${name} at (${pt.x},${pt.z})`);
        if (refReserve >= 0) {
          assert.equal(
            proj.reserve,
            0,
            `${name} at (${pt.x},${pt.z}): expected 0, got ${proj.reserve} (ref=${refReserve})`,
          );
        } else {
          assert.ok(
            Math.abs(proj.reserve - refReserve) <= 2e-5,
            `${name} at (${pt.x},${pt.z}): active=${proj.reserve} vs ref=${refReserve}`,
          );
        }
      }
    }

    // Grazing borderline point (`dist = 3e-5 m` inside `(zeroBound, clearOutside)` on a 10 m contact): must NOT falsely certify.
    const grazingQuestion: IBearingQuestion = {
      contacts: [
        {
          relation: 0,
          corners: [
            { x: -5, y: 0, z: -5 },
            { x: 5, y: 0, z: -5 },
            { x: 5, y: 0, z: 5 },
            { x: -5, y: 0, z: 5 },
          ],
          habit: null,
          normal: { x: 0, y: 1, z: 0 },
          friction: 0,
          most: 300,
          pull: 0,
          share: null,
          force: null,
          passes: { along: { x: 0, y: 1, z: 0 }, least: 0, most: 300 },
        },
      ],
      force: { x: 0, y: 200, z: 0 },
      twist: 0,
      height: 0.5,
      near: 1e-9,
    };
    const grazingSolver = prepareBoundedSupportSolver();
    let grazingClarabelSolves: number = 0;
    const origPrepare = Quadratic.prepare.bind(Quadratic);
    const grazingSpy = vi
      .spyOn(Quadratic, "prepare")
      .mockImplementation((args) => {
        const prepared = origPrepare(args);
        return {
          solve: (req) => {
            ++grazingClarabelSolves;
            return prepared.solve(req);
          },
        };
      });
    try {
      // Prime exterior active basis on +x edge first, then query grazing point 3e-5 m outside +x edge.
      const primed = grazingSolver.project(grazingQuestion, { x: 8.0, z: 0 });
      assert.equal(primed.type, "certified");
      assert.equal(grazingClarabelSolves, 1);
      // Confirm active-set hits on a clearly outside point on the same +x edge (0 extra Clarabel solves).
      const clearHit = grazingSolver.project(grazingQuestion, { x: 7.5, z: 0.2 });
      assert.equal(clearHit.type, "certified");
      assert.equal(grazingClarabelSolves, 1);
      // Borderline grazing point (`3e-5 < clearOutside ≈ 7.07e-5`) MUST fail active-set gate and fall back to Clarabel.
      const grazing = grazingSolver.project(grazingQuestion, {
        x: 5 + 3e-5,
        z: 0,
      });
      assert.equal(
        grazingClarabelSolves,
        2,
        "borderline grazing point must fail active-set fast path and fall back to Clarabel",
      );
      assert.ok(
        grazing.type === "fallback" ||
          (grazing.type === "certified" && grazing.reserve < 0),
        `unexpected grazing outcome: ${JSON.stringify(grazing)}`,
      );
    } finally {
      grazingSpy.mockRestore();
    }
  });

  test("Astra audit soundness regressions: near-singular Fz active-set, clipped [-1, 4001] box expansion, and strict near zero band at x = 4001.00003", (): void => {
    const gravity = { x: 0, y: -9.81, z: 0 };

    // 1. Astra BLOCKING #1: Two frictionless points at z = -1, +1, y = x = 0, most = 2 each,
    //    net +1Y, zero twist, target origin. Warm interior using opposed normals (0, sqrt(0.99), ±0.1),
    //    then query with +Y and (0, sqrt(1 - e^2), e) where e = 1e-7. Exact Fz forces right load = 0,
    //    so support is singleton z = -1 and true reserve at origin is -1 m (NEVER 0!).
    const warmSolver = prepareBoundedSupportSolver();
    const warmQuestion: IBearingQuestion = {
      contacts: [
        {
          relation: 0,
          corners: [{ x: 0, y: 0, z: -1 }],
          habit: null,
          normal: { x: 0, y: Math.sqrt(0.99), z: 0.1 },
          friction: 0,
          most: 2,
          pull: 0,
          share: null,
          force: null,
        },
        {
          relation: 1,
          corners: [{ x: 0, y: 0, z: 1 }],
          habit: null,
          normal: { x: 0, y: Math.sqrt(0.99), z: -0.1 },
          friction: 0,
          most: 2,
          pull: 0,
          share: null,
          force: null,
        },
      ],
      force: { x: 0, y: 1, z: 0 },
      twist: 0,
      height: 0,
      near: 1e-6,
    };
    const warmed = warmSolver.project(warmQuestion, { x: 0, z: 0 });
    assert.equal(warmed.type, "certified");
    assert.equal(warmed.reserve, 0);

    const eps: number = 1e-7;
    const tiltQuestion: IBearingQuestion = {
      ...warmQuestion,
      contacts: [
        {
          ...warmQuestion.contacts[0]!,
          normal: { x: 0, y: 1, z: 0 },
        },
        {
          ...warmQuestion.contacts[1]!,
          normal: { x: 0, y: Math.sqrt(1 - eps * eps), z: eps },
        },
      ],
    };
    const tiltProj = warmSolver.project(tiltQuestion, { x: 0, z: 0 });
    assert.ok(
      tiltProj.type === "fallback" ||
        (tiltProj.type === "certified" && Math.abs(tiltProj.reserve + 1) <= 1e-4),
      `near-singular Fz must certify -1 or decline (never 0), got ${JSON.stringify(tiltProj)}`,
    );
    const tiltReader = prepareBearingReader(
      tiltQuestion.contacts,
      gravity,
      1e-4,
      warmSolver,
    );
    const tiltRead = tiltReader.read(
      { force: { x: 0, y: 1, z: 0 }, moment: { x: 0, y: 0, z: 0 } },
      { x: 0, y: 0, z: 0 },
      false,
    );
    assert.equal(tiltRead.success, true);
    assert.ok(
      Math.abs(tiltRead.value + 1) <= 1e-4,
      `expected true reserve -1 m under exact Fz, got ${tiltRead.value}`,
    );

    // 2. Astra BLOCKING #2A: Vertical x = ±1, net +1Y, left pull 2000, right 0..2001 gives x ∈ [-1, 4001].
    //    Must NOT clip at +1000 and drop the +x side; reserve at x = 5000 must be -999 (NOT 0!).
    const wideQuestion: IBearingQuestion = {
      contacts: [
        {
          relation: 0,
          corners: [{ x: -1, y: 0, z: 0 }],
          habit: null,
          normal: { x: 0, y: 1, z: 0 },
          friction: 0,
          most: null,
          pull: 2000,
          share: null,
          force: null,
        },
        {
          relation: 1,
          corners: [{ x: 1, y: 0, z: 0 }],
          habit: null,
          normal: { x: 0, y: 1, z: 0 },
          friction: 0,
          most: 2001,
          pull: 0,
          share: null,
          force: null,
        },
      ],
      force: { x: 0, y: 1, z: 0 },
      twist: 0,
      height: 0,
      near: 1e-6,
    };
    const wideRegion = measureBoundedSupport(wideQuestion, 1e-3, false);
    assert.ok(wideRegion !== undefined && wideRegion.bears === true);
    const wideAt5000 = measureRegionReserve(wideRegion, { x: 5000, z: 0 }, 1e-6);
    assert.ok(
      Math.abs(wideAt5000.reserve + 999) <= 1e-2,
      `expected reserve -999 at x = 5000 for [-1, 4001], got ${wideAt5000.reserve} region=${JSON.stringify(wideRegion)}`,
    );
    const wideAt4001 = measureRegionReserve(wideRegion, { x: 4001, z: 0 }, 1e-3);
    assert.equal(wideAt4001.reserve, 0);

    // Genuinely unbounded region (pull = Infinity) still discards certified-unbounded sides.
    const openQuestion: IBearingQuestion = {
      ...wideQuestion,
      contacts: [
        { ...wideQuestion.contacts[0]!, pull: Infinity },
        { ...wideQuestion.contacts[1]!, most: null },
      ],
    };
    const openRegion = measureBoundedSupport(openQuestion, 1e-3, false);
    assert.ok(openRegion !== undefined && openRegion.bears === true);
    const openAt5000 = measureRegionReserve(openRegion, { x: 5000, z: 0 }, 1e-6);
    assert.equal(openAt5000.reserve, 0);

    // 3. Astra BLOCKING #2B: Singleton x = 4001, target x = 4001.00003, near = 1e-6.
    //    Zero band MUST NOT be widened by target magnitude (never returns 0!).
    const singletonQuestion: IBearingQuestion = {
      contacts: [
        {
          relation: 0,
          corners: [{ x: 1, y: 0, z: 0 }],
          habit: null,
          normal: { x: 0, y: 1, z: 0 },
          friction: 0,
          most: null,
          pull: 0,
          share: null,
          force: 2001,
        },
        {
          relation: 1,
          corners: [{ x: -1, y: 0, z: 0 }],
          habit: null,
          normal: { x: 0, y: 1, z: 0 },
          friction: 0,
          most: null,
          pull: 2500,
          share: null,
          force: -2000,
        },
      ],
      force: { x: 0, y: 1, z: 0 },
      twist: 0,
      height: 0,
      near: 1e-6,
    };
    const singletonSolver = prepareBoundedSupportSolver();
    const nearTarget = singletonSolver.project(singletonQuestion, {
      x: 4001.00003,
      z: 0,
    });
    assert.ok(
      nearTarget.type === "fallback" ||
        (nearTarget.type === "certified" &&
          nearTarget.reserve < 0 &&
          Math.abs(nearTarget.reserve + 3e-5) <= 2e-6),
      `singleton at 4001.00003 with near=1e-6 must never certify 0, got ${JSON.stringify(nearTarget)}`,
    );
    const singletonReader = prepareBearingReader(
      singletonQuestion.contacts,
      gravity,
      1e-6,
      singletonSolver,
    );
    const singletonRead = singletonReader.read(
      { force: { x: 0, y: 1, z: 0 }, moment: { x: 0, y: 0, z: 0 } },
      { x: 4001.00003, y: 0, z: 0 },
      false,
    );
    assert.equal(singletonRead.success, true);
    assert.ok(
      singletonRead.value < 0 && Math.abs(singletonRead.value + 3e-5) <= 2e-6,
      `expected reserve -3e-5 at 4001.00003, got ${singletonRead.value}`,
    );
  });

  test("Astra closure audit: e = 2^-48 near-singular Fz (warm & cold) and x = +-65536 equal-share 2^-15 miss", (): void => {
    const gravity = { x: 0, y: -9.81, z: 0 };

    // Closure #1: Repeat near-singular Fz with e = 2^-48 on BOTH warm and cold paths.
    const warmSolver = prepareBoundedSupportSolver();
    const warmBase: IBearingQuestion = {
      contacts: [
        {
          relation: 0,
          corners: [{ x: 0, y: 0, z: -1 }],
          habit: null,
          normal: { x: 0, y: Math.sqrt(0.99), z: 0.1 },
          friction: 0,
          most: 2,
          pull: 0,
          share: null,
          force: null,
        },
        {
          relation: 1,
          corners: [{ x: 0, y: 0, z: 1 }],
          habit: null,
          normal: { x: 0, y: Math.sqrt(0.99), z: -0.1 },
          friction: 0,
          most: 2,
          pull: 0,
          share: null,
          force: null,
        },
      ],
      force: { x: 0, y: 1, z: 0 },
      twist: 0,
      height: 0,
      near: 1e-6,
    };
    const warmed = warmSolver.project(warmBase, { x: 0, z: 0 });
    assert.equal(warmed.type, "certified");
    assert.equal(warmed.reserve, 0);

    const tinyEps: number = 1 / 281474976710656; // 2^-48
    const tinyTilt: IBearingQuestion = {
      ...warmBase,
      contacts: [
        { ...warmBase.contacts[0]!, normal: { x: 0, y: 1, z: 0 } },
        { ...warmBase.contacts[1]!, normal: { x: 0, y: Math.sqrt(1 - tinyEps * tinyEps), z: tinyEps } },
      ],
    };
    for (const [label, solver] of [
      ["warm", warmSolver],
      ["cold", prepareBoundedSupportSolver()],
    ] as const) {
      const proj = solver.project(tinyTilt, { x: 0, z: 0 });
      assert.ok(
        proj.type === "fallback" ||
          (proj.type === "certified" && Math.abs(proj.reserve + 1) <= 1e-4),
        `e=2^-48 (${label}) must certify -1 or decline (never 0), got ${JSON.stringify(proj)}`,
      );
      const reader = prepareBearingReader(tinyTilt.contacts, gravity, 1e-4, solver);
      const read = reader.read(
        { force: { x: 0, y: 1, z: 0 }, moment: { x: 0, y: 0, z: 0 } },
        { x: 0, y: 0, z: 0 },
        false,
      );
      assert.equal(read.success, true);
      assert.ok(
        Math.abs(read.value + 1) <= 1e-4,
        `e=2^-48 (${label}) reserve must be -1 m, got ${read.value}`,
      );
    }

    // Closure #2: Large-coordinate equal-share miss (x = +-65536, vertical force 1,
    // twist 0, each share = 0.5, warm at 0, ask at x = 2^-15 ~ 30.5 um, near = 1e-6).
    const bigShareQuestion: IBearingQuestion = {
      contacts: [
        {
          relation: 0,
          corners: [{ x: -65536, y: 0, z: 0 }],
          habit: null,
          normal: { x: 0, y: 1, z: 0 },
          friction: 0,
          most: null,
          pull: 0,
          share: 0.5,
          force: null,
        },
        {
          relation: 1,
          corners: [{ x: 65536, y: 0, z: 0 }],
          habit: null,
          normal: { x: 0, y: 1, z: 0 },
          friction: 0,
          most: null,
          pull: 0,
          share: 0.5,
          force: null,
        },
      ],
      force: { x: 0, y: 1, z: 0 },
      twist: 0,
      height: 0,
      near: 1e-6,
    };
    const missX: number = 1 / 32768; // 2^-15 ~ 30.5176 um
    const shareWarm = prepareBoundedSupportSolver();
    const atOrigin = shareWarm.project(bigShareQuestion, { x: 0, z: 0 });
    assert.equal(atOrigin.type, "certified");
    assert.equal(atOrigin.reserve, 0);

    for (const [label, solver] of [
      ["warm", shareWarm],
      ["fresh", prepareBoundedSupportSolver()],
    ] as const) {
      const proj = solver.project(bigShareQuestion, { x: missX, z: 0 });
      assert.ok(
        proj.type === "fallback" ||
          (proj.type === "certified" &&
            proj.reserve < 0 &&
            Math.abs(proj.reserve + missX) <= 1e-6),
        `x=+-65536 equal-share miss (${label}) must never certify 0, got ${JSON.stringify(proj)}`,
      );
      const reader = prepareBearingReader(bigShareQuestion.contacts, gravity, 1e-6, solver);
      const read = reader.read(
        { force: { x: 0, y: 1, z: 0 }, moment: { x: 0, y: 0, z: 0 } },
        { x: missX, y: 0, z: 0 },
        false,
      );
      assert.equal(read.success, true);
      assert.ok(
        read.value < 0 && Math.abs(read.value + missX) <= 2e-6,
        `x=+-65536 equal-share (${label}) expected reserve -${missX}, got ${read.value}`,
      );
    }
  });
});
