import type {
  IAutoMovieInspectionDiagnostics,
  IAutoMovieInspectionTrail,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { isTrailMotionSample } from "./isTrailMotionSample";
import { readCaptureMotionTrails } from "./readCaptureMotionTrails";

const P = { x: 0, y: 0, z: 0 };
const SAMPLE = { entry: 0, projection: { status: "behind" } };

/** A stored clock is the film time it states, here `{ filmTime }`. */
function clock(value: unknown): IAutoMovieInspectionDiagnostics.ITime | null {
  return typeof value === "object" && value !== null && "filmTime" in value
    ? (value as IAutoMovieInspectionDiagnostics.ITime)
    : null;
}

function trail(path: string, times: number[], over: Record<string, unknown> = {}) {
  return {
    path,
    stationary: false,
    times,
    positions: times.flatMap((): number[] => [0, 0, 0]),
    motion: { samples: times.map((filmTime) => ({ ...SAMPLE, time: { filmTime } })) },
    ...over,
  };
}

describe("isTrailMotionSample", (): void => {
  test("checks entry, phase, forward, projection and support; a baseline needs a route", (): void => {
    const baseline = { time: 0, yawDeg: 0, position: P, tangent: P };
    assert.equal(isTrailMotionSample({ ...SAMPLE, entry: null, phase: 0, forward: P }, false), true);
    assert.equal(isTrailMotionSample({ ...SAMPLE, baseline }, true), true);
    assert.equal(isTrailMotionSample({ ...SAMPLE, baseline }, false), false);
    assert.equal(isTrailMotionSample({ ...SAMPLE, entry: 1.5 }, false), false);
    assert.equal(isTrailMotionSample({ ...SAMPLE, phase: 1 }, false), false);
    assert.equal(isTrailMotionSample({ ...SAMPLE, support: { success: true } }, false), false);
  });
});

describe("readCaptureMotionTrails", (): void => {
  test("returns the stored rows themselves when every clock is stored as read", (): void => {
    const rows = [trail("a", [0, 0.5]), trail("b", [1])];
    assert.equal(readCaptureMotionTrails(rows, clock), rows);
  });

  test("copies only a sample whose clock reads to a new object", (): void => {
    const read = (value: unknown) => {
      const time = clock(value);
      return time === null ? null : { ...time };
    };
    const rows = [trail("a", [0])];
    const [admitted] = readCaptureMotionTrails(rows, read) as IAutoMovieInspectionTrail[];
    assert.notEqual(admitted, rows[0]);
    assert.deepEqual(admitted, rows[0]);
  });

  test("refuses a clock that disagrees with its time or runs backwards", (): void => {
    const wrong = trail("a", [0]);
    wrong.motion.samples[0]!.time.filmTime = 0.25;
    assert.equal(readCaptureMotionTrails([wrong], clock), null);
    assert.equal(readCaptureMotionTrails([trail("a", [0.5, 0.25])], clock), null);
  });

  test("refuses an empty list, a malformed trail or mismatched positions", (): void => {
    assert.equal(readCaptureMotionTrails([], clock), null);
    assert.equal(readCaptureMotionTrails([trail("a", [0], { stationary: 1 })], clock), null);
    assert.equal(readCaptureMotionTrails([trail("a", [0], { positions: [0, 0] })], clock), null);
    assert.equal(readCaptureMotionTrails([trail("a", [0], { motion: { samples: [] } })], clock), null);
  });

  test("bounds each path to 1,201 times across segments and the still to 64 paths", (): void => {
    const half: number[] = Array.from({ length: 601 }, (_, i: number): number => i);
    assert.notEqual(readCaptureMotionTrails([trail("a", half), trail("a", half.slice(0, 600))], clock), null);
    assert.equal(readCaptureMotionTrails([trail("a", half), trail("a", half)], clock), null);
    const paths = Array.from({ length: 65 }, (_, i: number) => trail(`p${i}`, [0]));
    assert.notEqual(readCaptureMotionTrails(paths.slice(0, 64), clock), null);
    assert.equal(readCaptureMotionTrails(paths, clock), null);
  });
});
