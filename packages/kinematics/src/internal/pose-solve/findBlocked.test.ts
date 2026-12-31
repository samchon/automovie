import type { IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import type { AutoMovieKinematicsStatementMeasuring } from "../../services/AutoMovieKinematicsStatementMeasuring";
import { sweepScene } from "../statement-measuring/sweepScene";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { findBlocked } from "./findBlocked";
import { stateProblem } from "./stateProblem";

/** Cubes of 0.2 m, one link each, at the stated places along x. Every link but the first slides off it. */
function cubes(id: string, xs: readonly number[]): IAutoMovieRig {
  const block = createBlockRig({ id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  return {
    ...block,
    links: xs.map((x, index) => ({
      id: `link-${index}`,
      mass: null,
      solids: [{
        kind: "box" as const,
        id: `box-${index}`,
        material: "surface",
        halfExtents: { x: 0.1, y: 0.1, z: 0.1 },
        transform: { position: { x, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      }],
    })),
    joints: xs.slice(1).map((_, index) => ({
      id: `joint-${index}`,
      parent: "link-0",
      child: `link-${index + 1}`,
      frame: TRIAL_ORIGIN,
      motion: {
        type: "axes" as const,
        axes: [{ id: "slide", motion: "slide" as const, direction: { x: 0, y: 1, z: 0 }, range: { least: -0.1, most: 0.1 }, rest: 0 }],
      },
    })),
  };
}

/** A body of a cube at 0 and one at 1 m, with a cube of another body at `other`, every pair of which is kept apart. */
function blockedLimb(other: number) {
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING,
    id: "blocked-limb",
    end: atMoment("end"),
    bodies: [
      placeBody("a", cubes("a", [0, 1]), { place: TRIAL_ORIGIN }, true),
      placeBody("b", cubes("b", [other]), { place: TRIAL_ORIGIN }, true),
    ],
    statements: [
      momentAt("begin", 0),
      momentAt("end", 1),
      {
        type: "goal",
        id: "gap",
        when: { type: "moment", at: atMoment("begin") },
        aim: {
          type: "measure",
          measure: { type: "clearance", a: { bodies: ["a"] }, b: { bodies: ["b"] } },
          within: { least: 0 },
          tolerance: 0.005,
        },
      },
    ],
  };
  const timed = timeStaging(staging);
  const prepared = AutoMovieKinematicsClearanceMeasuring.prepare({
    rigs: timed.staging.bodies.map(({ rig }) => rig),
  }).value;
  const solids: AutoMovieKinematicsStatementMeasuring.ISolids = {
    bodies: prepared.bodies,
    first: prepared.first,
    slack: 0.0025,
    pairs: [0, 1].map((link) => ({
      pair: { type: "apart", a: prepared.first[0]! + link, b: prepared.first[1]!, gap: 0 },
      statement: 2,
      rank: 1000,
    })),
  };
  const near = {
    bodies: [
      { body: 0, root: TRIAL_ORIGIN, values: new Float64Array(1), velocity: null, rates: null },
      { body: 1, root: TRIAL_ORIGIN, values: new Float64Array(0), velocity: null, rates: null },
    ],
  };
  const problem = stateProblem({
    staging: timed.staging,
    part: {
      statements: Int32Array.of(2),
      unknowns: [{ body: 0, root: false, coordinates: new Int32Array(0) }],
      after: new Int32Array(0),
    },
    second: 0,
    side: "right",
    seconds: timed.schedule.seconds,
    near,
    costs: new Float64Array(0),
    habits: new Int32Array(0),
    guess: null,
    kept: [],
    ways: [],
    rolled: [],
    tied: [],
    tracks: [],
    moved: [],
    solids,
    bases: null,
    masses: [],
    reach: null,
    rates: null,
    rounds: 1,
  });
  return { solids, scene: sweepScene(problem.ground, near, []) };
}

describe("findBlocked", () => {
  test("tells how deep a limb stands in a solid and where that solid is", () => {
    // The outer cube spans 0.9 to 1.1 m, so one about 1.15 m overlaps it by 0.05 m.
    const { solids, scene } = blockedLimb(1.15);
    const found = findBlocked(solids, scene, 0, 1)!;
    assert.ok(Math.abs(found.depth - 0.05) < 1e-9);
    // The middle of the ball is a mean of the corners, so each coordinate carries a rounding.
    const { x, y, z } = found.from!;
    assert.ok(Math.abs(x - 1.15) < 1e-12 && Math.abs(y) < 1e-12 && Math.abs(z) < 1e-12, `from ${x}, ${y}, ${z}`);
  });

  test("leaves the solids before the limb out", () => {
    // The overlap is with the inner cube, which is no part of the limb behind link 1.
    const { solids, scene } = blockedLimb(0.15);
    assert.deepEqual(findBlocked(solids, scene, 0, 1), { depth: 0, from: null });
  });

  test("tells a limb that keeps its gap as clear", () => {
    const { solids, scene } = blockedLimb(1.5);
    assert.deepEqual(findBlocked(solids, scene, 0, 1), { depth: 0, from: null });
  });
});
