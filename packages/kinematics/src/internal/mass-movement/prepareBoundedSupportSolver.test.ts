import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySparseQuadratic,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsMassSupport } from "../../services/AutoMovieKinematicsMassSupport";
import { compressMassColumns } from "../test/compressMassColumns";
import { countPrograms } from "../test/countPrograms";
import { watchSupportSolver } from "../test/watchSupportSolver";
import { watchHost } from "../test/watchHost";
import type { IActiveProjectionState } from "./IActiveProjectionState";
import type { IBearingQuestion } from "./IBearingQuestion";
import type { IBoundedProjection } from "./IBoundedProjection";
import { buildBoundedSystem } from "./buildBoundedSystem";
import { extractActiveProjection } from "./extractActiveProjection";
import { isScalarNormalContact } from "./isScalarNormalContact";
import { measureBoundedSupport } from "./measureBoundedSupport";
import { measureMassSupport } from "./measureMassSupport";
import { prepareBearingReader } from "./prepareBearingReader";
import { prepareBoundedProgram } from "./prepareBoundedProgram";
import { prepareBoundedSupportSolver } from "./prepareBoundedSupportSolver";
import { prepareMassCsc } from "./prepareMassCsc";
import { solveActiveProjection } from "./solveActiveProjection";
import { stateContactRows } from "./stateContactRows";

describe("V8 profile Ranks #1, #2, #3 bounded-support optimization guards", (): void => {
  test("Rank #1: limited projection QP gives 0, -1, -Infinity in 1 projection and 0 direction calls, and falls back when undecided or exact", (): void => {
    const gravity = { x: 0, y: -9.81, z: 0 };
    const unitSquare: AutoMovieKinematicsMassSupport.IContact = {
      relation: 0,
      corners: [
        { x: -0.5, y: 0, z: -0.5 },
        { x: 0.5, y: 0, z: -0.5 },
        { x: 0.5, y: 0, z: 0.5 },
        { x: -0.5, y: 0, z: 0.5 },
      ],
      habit: null,
      normal: { x: 0, y: 1, z: 0 },
      friction: 0.6,
      most: 500,
      pull: 0,
      share: null,
      force: null,
      passes: { along: { x: 0, y: 1, z: 0 }, least: 0, most: 500 },
    };
    const contradictorySquare: AutoMovieKinematicsMassSupport.IContact = {
      ...unitSquare,
      most: 50,
    };
    const load = {
      force: { x: 0, y: 200, z: 0 },
      moment: { x: 0, y: 0, z: 0 },
    };

    const { solver, take } = watchSupportSolver();
    /** Read a new reader of the one solver, and tell its programs by what they were asked for. */
    const read = (
      contact: AutoMovieKinematicsMassSupport.IContact,
      about: IAutoMovieVector3,
      exact: boolean,
      asked: typeof solver = solver,
    ) => {
      const { value: { success, value }, programs } = countPrograms(() =>
        prepareBearingReader([contact], gravity, 1e-4, asked).read(load, about, exact));
      const spent = take();
      assert.equal(success, true);
      assert.equal(programs, spent.feasible + spent.project + spent.search, "no other program is solved");
      assert.equal(spent.feasible, 0);
      return { value: value!, ...spent };
    };

    // 1. Inside unit square: reserve = 0, 1 projection QP, 0 direction LPs.
    const inside = read(unitSquare, { x: 0.1, y: 1, z: -0.2 }, false);
    assert.equal(inside.value, 0);
    assert.deepEqual([inside.project, inside.search], [1, 0]);

    // 2. Outside unit square by exactly 1 m: reserve = -1, 1 projection QP, 0 direction LPs.
    const outside = read(unitSquare, { x: 1.5, y: 1, z: 0 }, false);
    assert.ok(Math.abs(outside.value + 1) <= 1e-8, `expected reserve -1, got ${outside.value}`);
    assert.deepEqual([outside.project, outside.search], [1, 0]);

    // 3. Contradictory force limits (most=50 < force=200): reserve = -Infinity, 1 projection QP, 0 direction LPs.
    const empty = read(contradictorySquare, { x: 0, y: 1, z: 0 }, false);
    assert.equal(empty.value, -Infinity);
    assert.deepEqual([empty.project, empty.search], [1, 0]);

    // 4. Undecided projection must fall back to directional outline and still return -1.
    let undecided: number = 0;
    const fallback = read(unitSquare, { x: 1.5, y: 1, z: 0 }, false, Object.assign(
      (...asked: Parameters<typeof solver>): boolean => solver(...asked),
      {
        search: solver.search,
        project: (): IBoundedProjection => {
          ++undecided;
          return { type: "fallback" };
        },
      },
    ));
    assert.ok(Math.abs(fallback.value + 1) <= 1e-8, `expected fallback reserve -1, got ${fallback.value}`);
    assert.equal(undecided, 1);
    assert.ok(fallback.search >= 4, `expected directional fallback solves, got ${fallback.search}`);

    // 5. exact = true must bypass projection and report exact positive interior margin (+0.5).
    const exact = read(unitSquare, { x: 0, y: 1, z: 0 }, true);
    assert.ok(Math.abs(exact.value - 0.5) <= 1e-6, `expected exact reserve +0.5, got ${exact.value}`);
    assert.equal(exact.project, 0);
    assert.ok(exact.search >= 4);
  });

  test("Rank #2: 16 eligible frictionless non-sliding corners use 16 force columns (18 with place), 0 tangent equalities, matching 3D wrench; sliding corner retains full 3D law", (): void => {
    const corners16 = [];
    for (let i: number = 0; i < 4; ++i)
      for (let j: number = 0; j < 4; ++j)
        corners16.push({ x: -0.3 + 0.2 * i, y: 0, z: -0.3 + 0.2 * j });

    const frictionlessContact: AutoMovieKinematicsMassSupport.IContact = {
      relation: 0,
      corners: corners16,
      habit: null,
      normal: { x: 0, y: 1, z: 0 },
      friction: 0,
      most: 500,
      pull: 0,
      share: null,
      force: null,
    };
    assert.equal(isScalarNormalContact(frictionlessContact), true);

    const question: IBearingQuestion = {
      contacts: [frictionlessContact],
      force: { x: 0, y: 200, z: 0 },
      twist: 0,
      height: 0,
      near: 1e-6,
    };

    // Feasibility system (no place variables): 16 force columns (instead of 48) and 0 tangent equalities.
    const feasSys = buildBoundedSystem(question, { x: 0, y: 0, z: 0 }, 1, null);
    assert.ok(feasSys !== null);
    assert.equal(feasSys.columns, 16, "16 eligible corners must yield 16 force columns, not 48");
    // Rows: 1 (most) + 16 (normal lower bounds) + 6 (3 force + 3 moment) = 23 (no 32 tangent equalities!).
    assert.equal(feasSys.rows, 23);

    // Projection / directional system (with 2 place variables): 18 columns (2 + 16, instead of 50).
    const projSys = buildBoundedSystem(question, { x: 0, y: 0, z: 0 }, 1, 1000);
    assert.ok(projSys !== null);
    assert.equal(projSys.columns, 18, "16 eligible corners + 2 place variables must yield 18 columns");
    assert.equal(projSys.rows, 25);

    // Scalar stateContactRows emits 17 rows (1 most + 16 pull) vs 3D 49 rows (1 most + 16 pull + 32 tangent equalities).
    function countRows(scalar: boolean): number {
      let count: number = 0;
      stateContactRows(frictionlessContact, 0, corners16.length, null, 200, scalar, {
        term: () => {},
        finish: () => { ++count; },
      });
      return count;
    }
    assert.equal(countRows(true), 17);
    assert.equal(countRows(false), 49);

    // Verify exact wrench and support polygon match on tilted frictionless contact with share, pull, passes, and cap.
    const tiltedNormal = AutoMovieGeometryVector3.normalize({ x: 0.3, y: 0.9, z: 0.2 });
    const tiltedContact: AutoMovieKinematicsMassSupport.IContact = {
      relation: 1,
      corners: [
        { x: -0.2, y: 0.1, z: -0.2 },
        { x: 0.2, y: 0.1, z: -0.2 },
        { x: 0.2, y: 0.1, z: 0.2 },
        { x: -0.2, y: 0.1, z: 0.2 },
      ],
      habit: null,
      normal: tiltedNormal,
      friction: 0,
      most: 400,
      pull: 20,
      share: 1,
      force: null,
      passes: { along: { x: 0, y: 1, z: 0 }, least: 50, most: 350 },
    };
    const tiltedForce = AutoMovieGeometryVector3.scale(tiltedNormal, 200);
    const tiltedQuestion: IBearingQuestion = {
      contacts: [tiltedContact],
      force: tiltedForce,
      twist: 0,
      height: 0.1,
      near: 1e-6,
    };
    // Solve reduced scalar system directly and verify reconstructed 3D corner forces satisfy 3D equilibrium.
    const reducedSys = buildBoundedSystem(tiltedQuestion, { x: 0, y: 0.1, z: 0 }, 1, 1000);
    assert.ok(reducedSys !== null);
    // 2 place + 4 scalar force + 4 shared pull parts = 10 columns (vs 2 + 12 + 4 = 18 in 3D).
    assert.equal(reducedSys.columns, 10);
    const csc = prepareMassCsc(
      reducedSys.rows,
      reducedSys.columns,
      reducedSys.entryRows,
      reducedSys.entryCols,
      reducedSys.entryVals,
      reducedSys.entryCount,
    );
    const hDiag = compressMassColumns(
      reducedSys.columns,
      reducedSys.columns,
      reducedSys.units.map((_, col) => [col, col, 0]),
    );
    const linear = new Array<number>(reducedSys.columns).fill(0);
    linear[0] = -1;
    const solved = AutoMovieGeometrySparseQuadratic.prepare({
      hessian: hDiag,
      constraints: csc.matrix,
    }).solve({
      hessian: hDiag,
      linear,
      constraints: csc.matrix,
      lower: reducedSys.lower,
      upper: reducedSys.upper,
    });
    assert.equal(solved.success, true);
    let sumFx: number = 0;
    let sumFy: number = 0;
    let sumFz: number = 0;
    for (const corner of reducedSys.corners) {
      assert.ok(corner.normal !== null);
      const fn: number = solved.value.x[corner.first]! * reducedSys.units[corner.first]!;
      sumFx += fn * corner.normal.x;
      sumFy += fn * corner.normal.y;
      sumFz += fn * corner.normal.z;
    }
    assert.ok(Math.abs(sumFx - tiltedForce.x) <= 1e-6);
    assert.ok(Math.abs(sumFy - tiltedForce.y) <= 1e-6);
    assert.ok(Math.abs(sumFz - tiltedForce.z) <= 1e-6);

    // Witness reconstruction via measureBoundedSupport preserves active bearer relation indices.
    const region = measureBoundedSupport(tiltedQuestion, 1e-3, true);
    assert.ok(region !== undefined && region.bears === true);
    assert.ok(region.corners.every((c) => c.bearers.includes(0)));

    // Sliding contact MUST NOT be reduced even when static friction is 0: retains 3 force columns and full sliding law.
    const slidingContact: AutoMovieKinematicsMassSupport.IContact = {
      relation: 2,
      corners: [{ x: 0.5, y: 0, z: 0 }],
      habit: null,
      normal: { x: 0, y: 1, z: 0 },
      friction: 0,
      most: null,
      pull: 0,
      share: null,
      force: null,
      slides: { against: { x: -1, y: 0, z: 0 }, friction: 0.4 },
    };
    assert.equal(isScalarNormalContact(slidingContact), false);
    const mixedSys = buildBoundedSystem(
      {
        contacts: [frictionlessContact, slidingContact],
        force: { x: 0, y: 200, z: 0 },
        twist: 0,
      },
      { x: 0, y: 0, z: 0 },
      1,
      null,
    );
    assert.ok(mixedSys !== null);
    // 16 scalar columns + 3 full 3D columns for the sliding corner = 19 columns.
    assert.equal(mixedSys.columns, 19);
    assert.equal(mixedSys.corners[16]!.normal, null);
  });

  test("Rank #3: 100 distinct loads with one pattern cause 1 symbolic preparation and 100 numeric updates; altered indices force preparation; CSC preserves explicit zeros and multiplicities", (): void => {
    // 1. Direct CSC scatter plan verification: explicit zeros, duplicate (row, col) multiplicities, changed values, altered index.
    const r0 = Int32Array.of(0, 1, 0, 2);
    const c0 = Int32Array.of(0, 0, 0, 1);
    const v0 = Float64Array.of(1.5, 0, 2.25, -3);
    const plan = prepareMassCsc(3, 2, r0, c0, v0, 4);
    const ref0 = compressMassColumns(3, 2, [
      [0, 0, 1.5],
      [1, 0, 0],
      [0, 0, 2.25],
      [2, 1, -3],
    ]);
    assert.deepEqual(plan.matrix.start, ref0.start);
    assert.deepEqual(plan.matrix.index, ref0.index);
    assert.deepEqual(plan.matrix.value, ref0.value);
    assert.equal(plan.matches(3, 2, r0, c0, 4), true);

    // Numeric refill updates explicit zero and duplicate sum in declared order.
    const v1 = Float64Array.of(-0.25, 4.5, 0.75, 10);
    plan.fill(v1, 4);
    const ref1 = compressMassColumns(3, 2, [
      [0, 0, -0.25],
      [1, 0, 4.5],
      [0, 0, 0.75],
      [2, 1, 10],
    ]);
    assert.deepEqual(plan.matrix.value, ref1.value);

    // Altered index forces mismatch.
    const rAltered = Int32Array.of(0, 2, 0, 2);
    assert.equal(plan.matches(3, 2, rAltered, c0, 4), false);

    // 2. 100 distinct loads on one contact pattern -> 1 symbolic preparation, 100 projection solves, exact match with fresh execution.
    const gravity = { x: 0, y: -9.81, z: 0 };
    const contact4: AutoMovieKinematicsMassSupport.IContact = {
      relation: 0,
      corners: [
        { x: -0.4, y: 0, z: -0.4 },
        { x: 0.4, y: 0, z: -0.4 },
        { x: 0.4, y: 0, z: 0.4 },
        { x: -0.4, y: 0, z: 0.4 },
      ],
      habit: null,
      normal: { x: 0, y: 1, z: 0 },
      friction: 0.5,
      most: 600,
      pull: 0,
      share: null,
      force: null,
      passes: { along: { x: 0, y: 1, z: 0 }, least: 0, most: 600 },
    };

    /** The entries that one preparation of the pattern of a question checks. */
    const checksOf = (contact: AutoMovieKinematicsMassSupport.IContact, farthest: number, diag01: number): number => {
      const question = { contacts: [contact], force: { x: 0, y: 200, z: 0 }, twist: 0 };
      const program = prepareBoundedProgram(diag01)(question, { x: 0, y: 0, z: 0 }, 1, farthest)!;
      const { checks, programs } = countPrograms(() =>
        AutoMovieGeometrySparseQuadratic.prepare({ hessian: program.hessian, constraints: program.matrix }));
      assert.ok(checks > 0);
      assert.equal(programs, 0);
      return checks;
    };
    const solver = prepareBoundedSupportSolver();
    const samples: {
      readonly load: {
        readonly force: { readonly x: number; readonly y: number; readonly z: number };
        readonly moment: { readonly x: number; readonly y: number; readonly z: number };
      };
      readonly about: { readonly x: number; readonly y: number; readonly z: number };
      readonly result: number;
    }[] = [];

    const projected = countPrograms(() => {
      for (let i: number = 0; i < 100; ++i) {
        const angle: number = (2 * Math.PI * i) / 100;
        const lean: number = 15 + (i % 7) * 3;
        const load = {
          force: {
            x: lean * AutoMovieGeometryMath.cos(angle),
            y: 180 + i * 2,
            z: lean * AutoMovieGeometryMath.sin(angle),
          },
          moment: { x: 0, y: 0, z: 0 },
        };
        const about = {
          x: i % 2 === 0 ? 0.1 * AutoMovieGeometryMath.cos(angle) : 0.9 + 0.01 * i,
          y: 0.8,
          z: i % 2 === 0 ? 0.1 * AutoMovieGeometryMath.sin(angle) : 0,
        };
        const reader = prepareBearingReader([contact4], gravity, 1e-4, solver);
        const res = reader.read(load, about, false);
        assert.equal(res.success, true);
        samples.push({ load, about, result: res.value });
      }
    });
    assert.equal(
      projected.checks, checksOf(contact4, Infinity, 1),
      "100 distinct loads with one contact pattern must trigger exactly 1 Quadratic.prepare",
    );
    assert.equal(projected.programs, 100, "100 distinct loads must execute exactly 100 projection solves");

    // Altered contact index pattern (3 corners instead of 4) must force a new symbolic preparation.
    const contact3: AutoMovieKinematicsMassSupport.IContact = {
      ...contact4,
      corners: contact4.corners.slice(0, 3),
    };
    const altered = countPrograms(() =>
      prepareBearingReader([contact3], gravity, 1e-4, solver).read(samples[0]!.load, samples[0]!.about, false));
    assert.equal(altered.value.success, true);
    assert.equal(
      altered.checks, checksOf(contact3, Infinity, 1),
      "altered sparsity pattern must force a fresh Quadratic.prepare",
    );

    // Spot-check results against fresh independent exact readers.
    for (const idx of [0, 1, 25, 26, 75, 99]) {
      const { load, about, result } = samples[idx]!;
      const fresh = prepareBearingReader([contact4], gravity, 1e-4).read(load, about, true);
      assert.equal(fresh.success, true);
      if (fresh.value >= 0) assert.equal(result, 0);
      else
        assert.ok(
          Math.abs(result - fresh.value) <= 1e-6,
          `sample ${idx}: projected ${result} vs fresh exact ${fresh.value}`,
        );
    }

    // Also verify directional search reuse: 100 distinct directional questions reuse 1 Quadratic.prepare.
    const directed = countPrograms(() => {
      const dirSolver = prepareBoundedSupportSolver();
      for (let i: number = 0; i < 100; ++i) {
        const q: IBearingQuestion = {
          contacts: [contact4],
          force: { x: -10 + 0.2 * i, y: 200 + i, z: 5 - 0.1 * i },
          twist: 0,
          height: 0,
          near: 1e-6,
        };
        const search = dirSolver.search(q, { x: 0, y: 0, z: 0 }, 1, 1000, false);
        const reach = search(1, 0);
        assert.equal(reach.type, "solved");
      }
    });
    assert.equal(
      directed.checks, checksOf(contact4, 1000, 0),
      "100 distinct directional loads with one pattern must prepare once",
    );
    assert.equal(directed.programs, 100, "100 distinct directional loads must run 100 numeric updates");
  });

  test("Soundness: +2001 N at x=+1 and -2000 N at x=-1 (feasible at x=4001 outside +-OPEN box) never falsely reports empty/-Infinity, while genuinely infeasible systems certify empty", (): void => {
    const gravity = { x: 0, y: -9.81, z: 0 };
    const pushContact: AutoMovieKinematicsMassSupport.IContact = {
      relation: 0,
      corners: [{ x: 1, y: 0, z: 0 }],
      habit: null,
      normal: { x: 0, y: 1, z: 0 },
      friction: 0,
      most: null,
      pull: 0,
      share: null,
      force: 2001,
    };
    const pullContact: AutoMovieKinematicsMassSupport.IContact = {
      relation: 1,
      corners: [{ x: -1, y: 0, z: 0 }],
      habit: null,
      normal: { x: 0, y: 1, z: 0 },
      friction: 0,
      most: null,
      pull: 2500,
      share: null,
      force: -2000,
    };
    const question: IBearingQuestion = {
      contacts: [pushContact, pullContact],
      force: { x: 0, y: 1, z: 0 },
      twist: 0,
      height: 0,
      near: 1e-6,
    };
    const load = {
      force: { x: 0, y: 1, z: 0 },
      moment: { x: 0, y: 0, z: 0 },
    };

    const solver = prepareBoundedSupportSolver();

    // 1. Unboxed projection certifies reserve = 0 at the exact feasible point (4001, 0) outside +-1000.
    const atFeasible = solver.project(question, { x: 4001, z: 0 });
    assert.equal(atFeasible.type, "certified");
    assert.equal(atFeasible.reserve, 0);

    // 2. Unboxed projection certifies exact finite distance -4001 from origin (never -Infinity).
    const atOrigin = solver.project(question, { x: 0, z: 0 });
    assert.equal(atOrigin.type, "certified");
    assert.ok(
      Math.abs(atOrigin.reserve + 4001) <= 1e-4,
      `expected reserve -4001, got ${atOrigin.reserve}`,
    );

    // 3. prepareBearingReader with exact=false returns 0 at (4001, 0) and -4001 at origin.
    const reader = prepareBearingReader([pushContact, pullContact], gravity, 1e-3, solver);
    const readFeasible = reader.read(load, { x: 4001, y: 1, z: 0 }, false);
    assert.equal(readFeasible.success, true);
    assert.equal(readFeasible.value, 0);
    const readOrigin = reader.read(load, { x: 0, y: 1, z: 0 }, false);
    assert.equal(readOrigin.success, true);
    assert.ok(
      Math.abs(readOrigin.value + 4001) <= 1e-4,
      `expected reader reserve -4001, got ${readOrigin.value}`,
    );

    // 4. measureBoundedSupport recenters outside +-OPEN box and finds bears: true at (4001, 0).
    const region = measureBoundedSupport(question, 1e-3, true);
    assert.ok(region !== undefined && region.bears === true);
    assert.ok(region.corners.length >= 1);
    assert.ok(
      Math.abs(region.corners[0]!.x - 4001) <= 1e-3 &&
        Math.abs(region.corners[0]!.z) <= 1e-3,
      `expected corner near (4001, 0), got (${region.corners[0]!.x}, ${region.corners[0]!.z})`,
    );

    // 5. Genuinely infeasible contacts (sum 2001 - 1999 = 2 N !== 1 N) still certify empty / -Infinity.
    const infeasiblePull: AutoMovieKinematicsMassSupport.IContact = {
      ...pullContact,
      force: -1999,
    };
    const infeasibleQuestion: IBearingQuestion = {
      ...question,
      contacts: [pushContact, infeasiblePull],
    };
    const projEmpty = solver.project(infeasibleQuestion, { x: 0, z: 0 });
    assert.equal(projEmpty.type, "empty");
    const readerEmpty = prepareBearingReader([pushContact, infeasiblePull], gravity, 1e-3, solver).read(
      load,
      { x: 0, y: 1, z: 0 },
      false,
    );
    assert.equal(readerEmpty.success, true);
    assert.equal(readerEmpty.value, -Infinity);
    const outlineEmpty = measureBoundedSupport(infeasibleQuestion, 1e-3, false);
    assert.ok(outlineEmpty !== undefined && outlineEmpty.bears === false);
  });
});

describe("bounded contact layouts", (): void => {
  const zero = { x: 0, y: 0, z: 0 };
  const up = { x: 0, y: 1, z: 0 };
  const contact: AutoMovieKinematicsMassSupport.IContact = {
    relation: 12, normal: up, pull: 2, friction: 0.5, most: 200,
    force: null, share: null, habit: null,
    corners: [
      { x: -1, y: 0, z: -1 }, { x: 1, y: 0, z: -1 },
      { x: -1, y: 0, z: 1 }, { x: 1, y: 0, z: 1 },
    ],
  };

  test("full load witnesses and findings survive interleaved directional searches", (): void => {
    const { search } = prepareBoundedSupportSolver();
    const props: AutoMovieKinematicsMassSupport.IProps = {
      mass: 10, gravity: { x: 0, y: -10, z: 0 }, centre: up,
      force: zero, moment: zero, turning: zero, acceleration: zero,
      contacts: [contact], loads: true, tolerance: 1e-4,
    };
    let searches: number = 0;
    for (const mass of [10, 14, 10]) {
      const request = { ...props, mass };
      const answer = measureMassSupport(request, (...args) => {
        ++searches;
        assert.equal(args[4], true);
        return search(...args);
      });
      assert.deepEqual(answer, measureMassSupport(request));
      assert.ok(answer.success && answer.value.loads);
      assert.deepEqual([...answer.value.binding], [12]);
      assert.ok(Math.abs(answer.value.loads[0]!.force.y - mass * 10) <= 1e-6);
    }
    assert.equal(searches, 3);
    const missing = { ...props, contacts: [{ ...contact, friction: null }] };
    assert.deepEqual(measureMassSupport(missing, search), measureMassSupport(missing));
    const q = { contacts: [contact], force: { ...up, y: 100 }, twist: 0 };
    const a = search(q, zero, 1, 1000);
    const before = a(1, 0);
    const b = search({ ...q, twist: 2 }, up, 2, 1000, false);
    assert.equal(b(0, 1).type, "solved");
    assert.deepEqual(a(1, 0), before);
  });

  test("a load that the six equations carry inside every cone solves no program, cold or warm", (): void => {
    const solver = prepareBoundedSupportSolver();
    const patch = { ...contact, pull: 0, most: null };
    const question: IBearingQuestion = {
      contacts: [patch], force: { x: 0, y: 200, z: 0 }, twist: 0, height: 1, near: 1e-6,
    };
    // Inside the square the least forces of all four corners still press.
    for (const line of [{ x: 0, z: 0 }, { x: 0.2, z: -0.1 }, { x: -0.3, z: 0.3 }]) {
      const { value, programs } = countPrograms(() => solver(question, line));
      assert.deepEqual([value, programs], [true, 0], `at ${line.x}, ${line.z}`);
    }
    // Outside it no forces that press can carry the load, which only the program tells.
    const outside = countPrograms(() => solver(question, { x: 3, z: 0 }));
    assert.deepEqual([outside.value, outside.programs], [false, 1]);
  });

  test("alternating layouts reuse only their own scatter offsets and symbolic solve", (): void => {
    const prepare = prepareBoundedProgram(0);
    const patterns: AutoMovieGeometrySparseQuadratic.IPrepared[] = [];
    const layouts: AutoMovieKinematicsMassSupport.IContact[] = [
      contact,
      { ...contact, friction: 0, share: 0.5 },
      { ...contact, slides: { against: { x: 1, y: 0, z: 0 }, friction: 0.25 } },
      { ...contact, pull: Infinity, force: 10 },
      { ...contact, pull: 0, passes: { along: up, least: 0, most: 10 } },
      { ...contact, normal: null },
    ];
    for (const scale of [1, 2, 1]) {
      for (const [i, one] of layouts.entries()) {
        const question = {
          contacts: [one], force: { x: 0, y: 100 * scale, z: -0 }, twist: scale,
        };
        const program = prepare(question, up, scale, 1000);
        assert.ok(program);
        const fresh = prepareBoundedProgram(0)(question, up, scale, 1000);
        assert.ok(fresh);
        assert.deepEqual(program.matrix, fresh.matrix);
        assert.deepEqual(program.system.lower, fresh.system.lower);
        assert.deepEqual(program.system.upper, fresh.system.upper);
        if (patterns[i]) assert.equal(program.prepared, patterns[i]);
        else patterns.push(program.prepared);
      }
    }
    assert.equal(new Set(patterns).size, layouts.length);
  });

  test("local sliding equalities leave only wrench rows even beyond 128 columns", (): void => {
    for (const count of [48, 96]) {
      const question: IBearingQuestion = {
        contacts: Array.from({ length: count }, (_, i) => ({
          ...contact, relation: i, pull: 0, most: null,
          corners: [{ x: i % 2 ? 1 : -1, y: 0, z: 0 }],
          slides: { against: { x: 1, y: 0, z: 0 }, friction: 0 },
        })),
        force: up, height: 0, twist: 0, near: 1e-9,
      };
      const program = prepareBoundedProgram(1)(question, zero, 1, Infinity);
      assert.ok(program);
      const { system, matrix } = program;
      const prevX: Float64Array = new Float64Array(matrix.columns);
      for (const { first } of system.corners) prevX[first + 1] = 1 / count;
      const hit = solveActiveProjection(
        question, { x: 0.25, z: 0 }, zero, 1, 0.25, 0, system, matrix,
        { prevX, interior: true, activeRows: [], activeSides: [] },
      );
      assert.deepEqual(hit?.result, { type: "certified", reserve: 0 });
      for (const [i, { first }] of system.corners.entries()) {
        const weight: number = (i % 2 ? 1.25 : 0.75) / count;
        assert.ok(Math.abs(hit!.nextState.prevX[first + 1]! - weight) <= 1e-12);
      }
    }
  });

  for (const count of [8, 16]) for (const interior of [true, false])
    test(`one contact basis for ${count} changing targets on the ${interior ? "inside" : "edge"} of a square`, () => {
      const typed = Object.getPrototypeOf(Float64Array.prototype) as typeof Float64Array.prototype;
      const prepare = prepareBoundedProgram(1);
      const patch = { ...contact, pull: 0, most: null, friction: 0 };
      const question: IBearingQuestion = {
        contacts: [patch], force: up, height: 0, twist: 0, near: 1e-9,
      };
      const program = prepare(question, zero, 1, Infinity);
      assert.ok(program);
      const initial = extractActiveProjection(
        program.matrix, interior ? [0, 0, .25, .25, .25, .25] : [1, 0, 0, .5, 0, .5],
        program.system.lower, program.system.upper, interior,
      );
      assert.ok(initial);
      let state: IActiveProjectionState = initial;
      let work = 0;
      let first = 0;
      for (let i = 0; i < count; ++i) {
        const x = (interior ? 0 : 1.5) + i / (4 * count);
        const z = (i % 2 ? -1 : 1) * (count - i) / (4 * count);
        const current = prepare(question, zero, 1, Infinity);
        assert.ok(current);
        const solve = (seed: IActiveProjectionState) => solveActiveProjection(
          question, { x, z }, zero, 1, x, z, current.system, current.matrix, seed,
        );
        const { calls, value } = watchHost(typed, "slice", () => solve(state));
        // One copy of the previous force vector. Each additional copy starts
        // Gram-Schmidt on a row of the local or reduced wrench matrix.
        work += calls.length - 1;
        if (!i) first = work;
        const { prevX, activeRows, activeSides } = state;
        const rebuilt = solve({ prevX, activeRows, activeSides, interior });
        assert.ok(value && rebuilt);
        assert.deepEqual(value.nextState.prevX, rebuilt.nextState.prevX);
        assert.deepEqual(value.result, rebuilt.result);
        assert.ok(value.result.type === "certified");
        assert.ok(Math.abs(value.result.reserve - (interior ? 0 : 1 - x)) <= question.near);
        state = value.nextState;
      }
      assert.ok(first >= 6);
      assert.equal(work, first);
    });

  test("successive load shares update both equality bounds and reject an inconsistent wrench", () => {
    const prepare = prepareBoundedProgram(1);
    let state: IActiveProjectionState = {
      interior: true, prevX: Float64Array.of(0, 0, .25, .25, .25, .25),
      activeRows: [], activeSides: [],
    };
    for (const [left, right] of [[.5, .5], [.25, .75], [.75, .25], [.5, .25]] as const) {
      const question: IBearingQuestion = {
        contacts: [left, right].map((share, relation) => ({
          ...contact, relation, share, friction: 0, pull: 0, most: null,
          corners: [{ x: -1, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }],
        })),
        force: up, height: 0, twist: 0, near: 1e-9,
      };
      const program = prepare(question, zero, 1, Infinity);
      assert.ok(program);
      const hit = solveActiveProjection(
        question, zero, zero, 1, 0, 0, program.system, program.matrix, state,
      );
      if (left + right !== 1) {
        assert.equal(hit, null);
        continue;
      }
      assert.ok(hit);
      state = hit.nextState;
      for (const [i, expected] of [left, left, right, right].entries())
        assert.ok(Math.abs(state.prevX[i + 2]! - expected / 2) <= 1e-12);
    }
  });

  test("the support face changes on crossing, returning and resizing with the same row layout", () => {
    const { project } = prepareBoundedSupportSolver();
    for (const [width, x] of [[1, 0], [1, .2], [1, 2], [1, 3], [1, .1], [1, .2],
      [.5, .3], [.5, 1], [.5, 1.5], [1, 1.5], [1, 0]] as const) {
      const question: IBearingQuestion = {
        contacts: [{ ...contact, pull: 0, most: null, friction: 0,
          corners: contact.corners.map((p) => ({ ...p, x: p.x * width })) }],
        force: up, height: 0, twist: 0, near: 1e-7,
      };
      const line = { x, z: .1 };
      const answer = project(question, line);
      const cold = prepareBoundedSupportSolver().project(question, line);
      assert.ok(answer.type === "certified" && cold.type === "certified");
      assert.ok(Math.abs(answer.reserve - cold.reserve) <= question.near);
      assert.ok(Math.abs(answer.reserve - Math.min(0, width - x)) <= question.near);
    }
  });

  test("active projection certifies interior and exterior reserves identically across miniature and giant scales", (): void => {
    const gravity = { x: 0, y: -9.81, z: 0 };
    const load = { force: { x: 0, y: 200, z: 0 }, moment: { x: 0, y: 0, z: 0 } };
    for (const scale of [1e-3, 1e3]) {
      const patch: AutoMovieKinematicsMassSupport.IContact = {
        ...contact,
        corners: [
          { x: -0.5 * scale, y: 0, z: -0.5 * scale },
          { x: 0.5 * scale, y: 0, z: -0.5 * scale },
          { x: 0.5 * scale, y: 0, z: 0.5 * scale },
          { x: -0.5 * scale, y: 0, z: 0.5 * scale },
        ],
        most: 500,
        pull: 0,
        passes: { along: { x: 0, y: 1, z: 0 }, least: 0, most: 500 },
      };
      const solver = prepareBoundedSupportSolver();
      const reader = prepareBearingReader([patch], gravity, 1e-4 * scale, solver);
      const firstInside = reader.read(load, { x: 0.1 * scale, y: scale, z: -0.1 * scale }, false);
      const warmInside = reader.read(load, { x: 0.12 * scale, y: scale, z: -0.08 * scale }, false);
      assert.equal(firstInside.success, true);
      assert.equal(warmInside.success, true);
      assert.equal(firstInside.value, 0);
      assert.equal(warmInside.value, 0);
      const firstOutside = reader.read(load, { x: 1.5 * scale, y: scale, z: 0 }, false);
      const warmOutside = reader.read(load, { x: 1.6 * scale, y: scale, z: 0 }, false);
      assert.equal(firstOutside.success, true);
      assert.equal(warmOutside.success, true);
      assert.ok(
        Math.abs(firstOutside.value + 1 * scale) <= 1e-4 * scale,
        `scale ${scale}: expected -${scale}, got ${firstOutside.value}`,
      );
      assert.ok(
        Math.abs(warmOutside.value + 1.1 * scale) <= 1e-4 * scale,
        `scale ${scale}: expected -${1.1 * scale}, got ${warmOutside.value}`,
      );
    }
  });
});
