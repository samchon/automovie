import type {
  IAutoMovieMotionInterval,
  IAutoMovieRig,
  IAutoMovieStagedCurve,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { createContext } from "../motion-measuring/createContext";
import { findComforts } from "../motion-measuring/findComforts";
import { acceptStaged } from "../test/acceptStaged";
import { drawRig } from "../test/drawRig";
import { readComfort } from "./readComfort";

const DEGREE: number = 180 / Math.PI;
const WHOLE: IAutoMovieMotionInterval = { start: 0, end: 1 };

function buildContext(count: number) {
  const declared: IAutoMovieRig = drawRig(
    [-1, ...Array.from({ length: count }, (_, index) => index)],
    (link) => ({
      range: null,
      rest: 0,
      comfort: {
        type: "square",
        below: link === count ? 5 : 1,
        above: link === count ? 5 : 1,
      },
    }),
  );
  const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: declared }));
  const curves: readonly IAutoMovieStagedCurve[] = Array.from({ length: count }, (_, i) => ({
    kind: "scalar",
    width: 1,
    times: Float64Array.of(0, 1),
    // Peak at t = 0.5 with greatest contribution from the last coordinate.
    coefficients: Float64Array.from(
      [0, (i + 1) * 0.1, -(i + 1) * 0.1, 0],
      (one) => one * DEGREE,
    ),
  }));
  const body = { id: "one", rig, fixed: false, start: null, from: 0, to: 1 };
  const context = createContext({
    schedule: { seconds: Float64Array.of(0, 1), phases: [], missed: [] },
    staging: {
      bodies: [body],
      moments: [],
      durations: [],
      statements: [],
      choices: [],
      cycles: [],
      staging: {
        type: "staging",
        id: "comfort",
        bodies: [],
        statements: [],
        tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
        gravity: { x: 0, y: -9.81, z: 0 },
        clearance: null,
      },
    },
    motion: {
      type: "staged-motion",
      staging: "comfort",
      digest: "",
      interval: WHOLE,
      curves,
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
        still: new Float64Array(count),
        coordinates: Int32Array.from({ length: count }, (_, i) => i),
      }],
    },
  }, null);
  const uses = findComforts(context.staging.bodies[0]!, null);
  assert.ok(typeof uses !== "string");
  return { context, uses, rig };
}

describe("readComfort", (): void => {
  test("reuses supplied comfort uses without re-scanning rig coordinates per coordinate", (): void => {
    const count = 32;
    const { context, uses, rig } = buildContext(count);
    let coordinateTableReads = 0;
    const countedRig = {
      ...rig,
      coordinates: new Proxy(rig.coordinates, {
        get(target, prop, receiver) {
          if (prop === "keys" || typeof prop === "string" && /^\d+$/.test(prop))
            coordinateTableReads += 1;
          return Reflect.get(target, prop, receiver);
        },
      }),
    };
    const countedContext = {
      ...context,
      staging: {
        ...context.staging,
        bodies: [{ ...context.staging.bodies[0]!, rig: countedRig }],
      },
    };
    const result = readComfort(countedContext, 0, uses);
    assert.ok(result !== null);
    assert.equal(result.coordinate.of, rig.coordinates[count - 1]!.of);
    assert.ok(Math.abs(result.at - 0.5) < 1e-3, `peak at ${result.at}`);
    assert.ok(result.most > 0);
    assert.ok(result.mean > 0 && result.mean < result.most);
    assert.equal(
      coordinateTableReads,
      0,
      `expected 0 redundant findComforts coordinate scans, got ${coordinateTableReads}`,
    );
  });

  test("returns null when the body never exists in the motion", (): void => {
    const { context, uses } = buildContext(2);
    const absent = {
      ...context,
      motion: {
        ...context.motion,
        bodies: [{ ...context.motion.bodies[0]!, exists: [] }],
      },
    };
    assert.equal(readComfort(absent, 0, uses), null);
  });
});
