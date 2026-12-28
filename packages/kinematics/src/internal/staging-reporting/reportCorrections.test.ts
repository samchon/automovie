import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedReads,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
  IAutoMovieStagingHeld,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { createContext } from "../motion-measuring/createContext";
import { acceptStaged } from "../test/acceptStaged";
import { drawRig } from "../test/drawRig";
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
});
