import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { IPasses } from "../leg-solving/IPasses";
import type { ITimed } from "../leg-solving/ITimed";
import { setTimes } from "../schedule-setting/setTimes";
import { readDeclaration } from "../staging-opening/readDeclaration";
import { bindPasses } from "../test/bindPasses";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBarLink } from "../test/trial/createBarLink";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { easeInteriorNear } from "./easeInteriorNear";

function armTimed(acceleration: number, end: number = 0.9): ITimed {
  const rig: IAutoMovieRig = {
    type: "rig",
    id: "arm",
    materials: [{ id: "m", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
    links: [
      createBarLink({ id: "base", from: { x: 0, y: 0, z: 0 }, to: { x: 0, y: 0.1, z: 0 }, radius: 0.04, material: "m", mass: null, centre: 0.5, gyration: 0.3 }),
      createBarLink({ id: "limb", from: { x: 0, y: 0.1, z: 0 }, to: { x: 0, y: 0.6, z: 0 }, radius: 0.03, material: "m", mass: 1, centre: 0.5, gyration: 0.3 }),
    ],
    joints: [{
      id: "lift",
      parent: "base",
      child: "limb",
      frame: TRIAL_ORIGIN,
      motion: {
        type: "axes",
        axes: [{
          id: "lift",
          motion: "turn",
          direction: { x: 1, y: 0, z: 0 },
          range: { least: -120, most: 120 },
          rest: 0,
          speed: 720,
          acceleration,
        }],
      },
    }],
    sites: [],
  };
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING,
    id: "ease-interior",
    end: atMoment("end"),
    bodies: [placeBody("arm", rig, {}, true)],
    statements: [momentAt("begin", 0.7), momentAt("end", end)],
  };
  const passes: IPasses = bindPasses();
  const declared = valueOf(readDeclaration({ passes, staging, rig: () => { throw new Error("inline"); } }));
  return valueOf(setTimes({ passes, ...declared, ways: [], state: { durations: [], limits: new Map(), wanted: [] } }));
}

function cubicPiece(t0: number, t1: number, q0: number, v0: number, q1: number, v1: number): IAutoMovieResolvedPieces {
  const coefficients: Float64Array = new Float64Array(4);
  AutoMovieGeometryCubicPieceOperations.writeCubicPiece(coefficients, 0, t1 - t0, q0, v0, q1, v1);
  return {
    body: 0,
    interval: { start: t0, end: t1 },
    holder: -1,
    place: { kind: "place", width: 3, times: Float64Array.of(t0, t1), coefficients: new Float64Array(12) },
    attitude: { kind: "attitude", width: 4, times: Float64Array.of(t0, t1), coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0) },
    coordinates: [{ kind: "scalar", width: 1, times: Float64Array.of(t0, t1), coefficients }],
    still: Float64Array.of(q0),
  };
}

function peakA(h: number, q0: number, v0: number, q1: number, v1: number): number {
  const c: Float64Array = new Float64Array(4);
  AutoMovieGeometryCubicPieceOperations.writeCubicPiece(c, 0, h, q0, v0, q1, v1);
  return Math.max(Math.abs(2 * c[2]!), Math.abs(2 * c[2]! + 6 * c[3]! * h));
}

function valueOf<T>(result: IAutoMovieStagingResult<T, unknown>): T {
  assert.ok(result.success);
  return result.value;
}

describe("easeInteriorNear", (): void => {
  test.each([0, 2, -2])("every pass eases like its written pieces and leaves the seam intact (rise %s)", (rise) => {
    const timed = armTimed(50, 2);
    const open = [{ body: 0, root: false, coordinates: Int32Array.of(0) }];
    const speed = 10 + rise;
    const first = cubicPiece(0, 1, 0, speed, rise, speed);
    const last = cubicPiece(1, 2, rise, speed, 2 * rise, speed);
    const repeated = {
      ...cubicPiece(0, 2, 0, speed, 2 * rise, speed),
      coordinates: [{ ...first.coordinates[0]!, repeats: { count: 2, rise: Float64Array.of(rise) } }],
    };
    for (const pieces of [[repeated], [first, last]]) {
      for (const t of [0, 1, 2])
        assert.equal(valueOf(easeInteriorNear(timed, pieces, open, t)), null);
      // q = 10t - 30t² + 20t³ plus the linear rise. The cubic peaks
      // at 60 degrees/s². Two halves of -40 and +40 give -10 at midspan.
      for (const t of [0.5, 1.5]) {
        const pose = valueOf(easeInteriorNear(timed, pieces, open, t));
        assert.ok(pose);
        const body = pose.bodies[0]!;
        assert.equal(body.values[0], rise * t);
        assert.equal(body.rates![0], rise - 10);
      }
    }
  });

  test("eases an interior knot below the acceleration limit when only the cubic overshoots", (): void => {
    const timed: ITimed = armTimed(7200);
    const piece = cubicPiece(0.7, 0.9, 41.57, -99.1, 10, 203);
    assert.ok(peakA(0.2, 41.57, -99.1, 10, 203) > 7200);

    const eased = valueOf(
      easeInteriorNear(timed, [piece], [{ body: 0, root: false, coordinates: Int32Array.of(0) }], 0.85),
    );
    assert.ok(eased !== null);
    const body = eased.bodies[0]!;
    const q: number = body.values[0]!;
    const v: number = body.rates![0]!;
    const leftPeak: number = peakA(0.15, 41.57, -99.1, q, v);
    const rightPeak: number = peakA(0.05, q, v, 10, 203);
    assert.ok(Math.max(leftPeak, rightPeak) < 6000, `expected < 6000, got ${Math.max(leftPeak, rightPeak)}`);
  });

  test("returns null when the cubic already satisfies limits or when excess is certain", (): void => {
    const within = valueOf(
      easeInteriorNear(
        armTimed(10000),
        [cubicPiece(0.7, 0.9, 41.57, -99.1, 10, 203)],
        [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
        0.85,
      ),
    );
    assert.equal(within, null);

    const certain = valueOf(
      easeInteriorNear(
        armTimed(2000),
        [cubicPiece(0.7, 0.9, 41.57, -99.1, 10, 203)],
        [{ body: 0, root: false, coordinates: Int32Array.of(0) }],
        0.85,
      ),
    );
    assert.equal(certain, null);
  });
});
