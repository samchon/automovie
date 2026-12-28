import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedReads,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStagedMotion,
  IAutoMovieStagingHeld,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { createContext } from "../motion-measuring/createContext";
import { acceptStaged } from "../test/acceptStaged";
import { drawRig } from "../test/drawRig";
import { watchHost } from "../test/watchHost";
import type { ICorrectionFacts } from "./ICorrectionFacts";
import { reportCorrections } from "./reportCorrections";

const WHOLE: IAutoMovieMotionInterval = { start: 0, end: 1 };

describe("reportCorrections", (): void => {
  test("indexes held causes per body once instead of scanning all held records for every corrected coordinate", (): void => {
    const coordCount = 24;
    const heldCount = 40;
    const declared: IAutoMovieRig = drawRig(
      [-1, ...Array.from({ length: coordCount }, (_, i) => i)],
      () => ({ range: null, rest: 0 }),
    );
    const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: declared }));
    const playedCurves: readonly IAutoMovieStagedCurve[] = Array.from({ length: coordCount }, () => ({
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(10, 0, 0, 0),
    }));
    const laidCurves: readonly IAutoMovieStagedCurve[] = Array.from({ length: coordCount }, () => ({
      kind: "scalar",
      width: 1,
      times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(0, 0, 0, 0),
    }));
    const statements = Array.from({ length: heldCount }, (_, i) => ({
      address: { path: [`stmt${i}`] },
      statement: { type: "keys" },
    }));
    const body = { id: "one", rig, fixed: false, start: null, from: 0, to: 1 };
    const motion = {
      type: "staged-motion" as const,
      staging: "corr",
      digest: "",
      interval: WHOLE,
      curves: playedCurves,
      orders: [],
      relations: [],
      events: [],
      instants: [],
      bodies: [{
        id: "one",
        rig,
        exists: [WHOLE],
        placements: [],
        loose: [],
        still: new Float64Array(coordCount),
        coordinates: Int32Array.from({ length: coordCount }, (_, i) => i),
      }],
    };
    const laid = { ...motion, curves: laidCurves };
    const context = createContext({
      schedule: { seconds: Float64Array.of(0, 1), phases: [], missed: [] },
      staging: {
        bodies: [body],
        moments: [],
        durations: [],
        statements: statements as unknown as never[],
        choices: [],
        cycles: [],
        staging: {
          type: "staging",
          id: "corr",
          bodies: [],
          statements: [],
          tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
          gravity: { x: 0, y: -9.81, z: 0 },
          clearance: null,
        },
      },
      motion,
    }, laid);
    const held: readonly IAutoMovieStagingHeld[] = Array.from({ length: heldCount }, (_, i) => ({
      statement: i,
      second: 0.5,
      type: "nearest",
      reason: null,
      against: [],
    }));
    const rawStatements = Array.from({ length: heldCount }, (_, i) => ({
      unknowns: [{ body: i === 0 ? 0 : 1, root: false, coordinates: Int32Array.of(0) }],
      masses: [],
      may: [],
      moments: [],
    }));
    let readLookups = 0;
    const reads = {
      statements: new Proxy(rawStatements, {
        get(target, prop, receiver) {
          if (typeof prop === "string" && /^\d+$/.test(prop)) readLookups += 1;
          return Reflect.get(target, prop, receiver);
        },
      }),
    } as unknown as IAutoMovieResolvedReads;
    const corrections = reportCorrections({ context, held, reads, masses: [], wanted: [] }, reads);
    assert.equal(corrections.length, coordCount);
    for (const one of corrections) {
      assert.deepEqual(one.for, [{ type: "statement", statement: { path: ["stmt0"] } }]);
    }
    assert.ok(
      readLookups <= heldCount,
      `expected <= ${heldCount} reads.statements lookups, got ${readLookups}`,
    );
  });

  test("reuses raw cell excursions on held-only edits with zero root isolation and on single-knot edits within two adjacent cells", (): void => {
    const cells: number = 8;
    const times = Float64Array.from({ length: cells + 1 }, (_, i) => i / cells);
    const hermite = (values: readonly number[]): Float64Array => {
      const coeffs = new Float64Array(cells * 4);
      for (let i: number = 0; i < cells; ++i) {
        const dt: number = times[i + 1]! - times[i]!;
        const y0: number = values[i]!;
        const y1: number = values[i + 1]!;
        const d: number = y1 - y0;
        coeffs[i * 4] = y0;
        coeffs[i * 4 + 1] = 0;
        coeffs[i * 4 + 2] = (3 * d) / (dt * dt);
        coeffs[i * 4 + 3] = (-2 * d) / (dt * dt * dt);
      }
      return coeffs;
    };
    const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({
      rig: drawRig([-1, 0], () => ({ range: null, rest: 0 })),
    }));
    const baseValues: readonly number[] = [0, 2, 0, 3, 0, 2, 0, 3, 0];
    const editedValues: readonly number[] = [0, 2, 0, 5, 0, 2, 0, 3, 0];
    const makeMotion = (
      body0Values: readonly number[],
      body1Values: readonly number[],
    ): IAutoMovieStagedMotion => ({
      type: "staged-motion" as const,
      staging: "inc",
      digest: "",
      interval: WHOLE,
      curves: [
        { kind: "scalar" as const, width: 1, times, coefficients: hermite(body0Values) },
        { kind: "scalar" as const, width: 1, times, coefficients: hermite(body1Values) },
      ],
      orders: [],
      relations: [],
      events: [],
      instants: [],
      bodies: [
        { id: "a", rig, exists: [WHOLE], placements: [], loose: [], still: new Float64Array(1), coordinates: Int32Array.of(0) },
        { id: "b", rig, exists: [WHOLE], placements: [], loose: [], still: new Float64Array(1), coordinates: Int32Array.of(1) },
      ],
    });
    const laid = makeMotion(new Array(cells + 1).fill(0), new Array(cells + 1).fill(0));
    const played0 = makeMotion(baseValues, baseValues);
    const played1 = makeMotion(editedValues, baseValues);
    const makeStaging = (stmt0Name: string): Parameters<typeof createContext>[0]["staging"] => ({
      bodies: [
        { id: "a", rig, fixed: false, start: null, from: 0, to: 1 },
        { id: "b", rig, fixed: false, start: null, from: 0, to: 1 },
      ],
      moments: [],
      durations: [],
      statements: [
        { address: { path: [stmt0Name], passes: [] }, statement: { type: "keys" } },
        { address: { path: ["stmt1"], passes: [] }, statement: { type: "keys" } },
      ] as unknown as never[],
      choices: [],
      cycles: [],
      staging: {
        type: "staging",
        id: "inc",
        bodies: [],
        statements: [],
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
      },
    });
    const reads = {
      statements: [
        { unknowns: [{ body: 0, root: false, coordinates: Int32Array.of(0) }], masses: [], may: [], moments: [] },
        { unknowns: [{ body: 1, root: false, coordinates: Int32Array.of(0) }], masses: [], may: [], moments: [] },
      ],
    } as unknown as IAutoMovieResolvedReads;
    const schedule = { seconds: Float64Array.of(0, 1), phases: [], missed: [] };
    const heldA: readonly IAutoMovieStagingHeld[] = [
      { statement: 0, second: 0.375, type: "nearest", reason: null, against: [] },
    ];
    const heldB: readonly IAutoMovieStagingHeld[] = [
      { statement: 0, second: 0.375, type: "nearest", reason: null, against: [{ type: "statement", statement: { path: ["newOpp"], passes: [] } }] },
    ];

    const typedArrayProto = Object.getPrototypeOf(Float64Array.prototype) as Float64Array;
    let facts0: ICorrectionFacts | undefined;
    const cold = watchHost(typedArrayProto, "map", () =>
      reportCorrections(
        { context: createContext({ schedule, staging: makeStaging("origStmt"), motion: played0 }, laid), held: heldA, reads, masses: [], wanted: [] },
        reads,
        undefined,
        { into: (f) => { facts0 = f; } },
      ),
    );
    assert.ok(facts0 !== undefined);
    // Cold run evaluates all 2 * 8 = 16 cells.
    assert.equal(cold.calls.length, 2 * cells);

    // Held-only edit (changed statement address + new opponent): 0 new cell root isolations, updated causes!
    let factsHeld: ICorrectionFacts | undefined;
    const heldOnly = watchHost(typedArrayProto, "map", () =>
      reportCorrections(
        { context: createContext({ schedule, staging: makeStaging("renamedStmt"), motion: played0 }, laid), held: heldB, reads, masses: [], wanted: [] },
        reads,
        undefined,
        { from: facts0, into: (f) => { factsHeld = f; } },
      ),
    );
    assert.equal(heldOnly.calls.length, 0, `expected 0 cell solves on held-only edit, got ${heldOnly.calls.length}`);
    const coldHeld = reportCorrections(
      { context: createContext({ schedule, staging: makeStaging("renamedStmt"), motion: played0 }, laid), held: heldB, reads, masses: [], wanted: [] },
      reads,
    );
    assert.deepEqual(heldOnly.value, coldHeld);
    assert.ok(heldOnly.value.some((c) => c.body === "a" && c.for.some((o) => o.type === "statement" && o.statement.path[0] === "renamedStmt")));
    assert.ok(heldOnly.value.some((c) => c.body === "a" && c.for.some((o) => o.type === "statement" && o.statement.path[0] === "newOpp")));

    // Single knot edit on body 0 (index 3) with fixed endpoint rates: <= 2 adjacent cells solved, 0 solves on body 1!
    const oneKnot = watchHost(typedArrayProto, "map", () =>
      reportCorrections(
        { context: createContext({ schedule, staging: makeStaging("renamedStmt"), motion: played1 }, laid), held: heldB, reads, masses: [], wanted: [] },
        reads,
        undefined,
        { from: factsHeld },
      ),
    );
    assert.ok(oneKnot.calls.length <= 2, `expected <= 2 adjacent cell solves, got ${oneKnot.calls.length}`);
    const coldOneKnot = reportCorrections(
      { context: createContext({ schedule, staging: makeStaging("renamedStmt"), motion: played1 }, laid), held: heldB, reads, masses: [], wanted: [] },
      reads,
    );
    assert.deepEqual(oneKnot.value, coldOneKnot);
  });
});
