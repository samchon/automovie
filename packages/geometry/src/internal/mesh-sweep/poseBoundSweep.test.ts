import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieHumanoidBone, IAutoMovieQuaternion, IAutoMovieSweep, IAutoMovieSweepBinding, IAutoMovieVector3 } from "@automovie/interface";

import type { IPoseSweepMotionResult } from "./IPoseSweepMotionResult";
import { poseBoundSweep } from "./poseBoundSweep";

const SECTION: IAutoMovieSweep.IStation["section"] = {
  type: "polygon",
  points: [
    { x: -0.1, y: -0.1 },
    { x: 0.1, y: -0.1 },
    { x: 0.1, y: 0.1 },
    { x: -0.1, y: 0.1 },
  ],
};

const SWEEP: IAutoMovieSweep = {
  spine: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }], normal: { x: 1, y: 0, z: 0 } },
  stations: [
    { at: 0, section: SECTION },
    { at: 1, section: SECTION },
  ],
  correspondence: "parameter",
};

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

function binding(stations: IAutoMovieSweepBinding["stations"]): IAutoMovieSweepBinding {
  return { points: ["hips", "spine"], stations } as IAutoMovieSweepBinding;
}

function still(): IPoseSweepMotionResult {
  return { rotation: IDENTITY, apply: (p: IAutoMovieVector3): IAutoMovieVector3 => p };
}

/** The posed sweep of a binding whose volume, where asked, is kept. */
function pose(...input: Parameters<typeof poseBoundSweep>): IAutoMovieSweep {
  const result = poseBoundSweep(...input);
  assert.ok(result.success);
  return result.value;
}

function props(bound: IAutoMovieSweepBinding, volumeDeviation?: number) {
  return { sweep: SWEEP, binding: bound, rest: [], posed: [], volumeDeviation };
}

describe("poseBoundSweep", (): void => {
  test("moves spine points by their own bones and turns the normal by the first", (): void => {
    // A quarter turn about +y carries +x to -z.
    const quarter: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    const motion = (bone: AutoMovieHumanoidBone): IPoseSweepMotionResult =>
      bone === "hips"
        ? { rotation: quarter, apply: (p: IAutoMovieVector3): IAutoMovieVector3 => ({ ...p, x: p.x + 1 }) }
        : { rotation: IDENTITY, apply: (p: IAutoMovieVector3): IAutoMovieVector3 => ({ ...p, z: p.z + 2 }) };
    const posed: IAutoMovieSweep = pose(props(binding([["hips"], ["spine"]])), motion);
    assert.deepEqual(posed.spine.points, [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 2 }]);
    const n: IAutoMovieVector3 = posed.spine.normal;
    assert.ok(Math.abs(n.x) <= 1e-15 && Math.abs(n.y) <= 1e-15 && Math.abs(n.z + 1) <= 1e-15, JSON.stringify(n));
    assert.equal(posed.stations.length, 2);
    assert.equal(posed.scale, undefined);
  });

  test("a still pose gives joint and single stations the rest section rotation", (): void => {
    const single: IAutoMovieSweep = pose(props(binding([["hips"], ["spine"]])), still);
    const joint: IAutoMovieSweep = pose(props(binding([["hips", "spine"], ["spine"]])), still);
    assert.deepEqual(single.spine, SWEEP.spine);
    for (const key of ["x", "y", "z", "w"] as const)
      assert.ok(Math.abs(single.stations[0]!.rotation![key] - joint.stations[0]!.rotation![key]) <= 1e-15, key);
  });

  test("volume preservation settles a joint at the rest volume for a still pose", (): void => {
    const kept: IAutoMovieSweep = pose(props(binding([["hips", "spine"], ["spine"]]), 1e-6), still);
    assert.ok(kept.scale !== undefined && kept.scale.length > 0);
    for (const knot of kept.scale) assert.ok(Math.abs(knot.value - 1) <= 1e-6, JSON.stringify(knot));
    // Without a joint there is nothing to settle.
    assert.equal(pose(props(binding([["hips"], ["spine"]]), 1e-6), still).scale, undefined);
  });

  test("brings the nearest sweep with the miss where the joints cannot keep the volume", (): void => {
    // The only joint stands at the free end. The spine is drawn out to 1,000 times its length, and
    // however far that joint closes, the section at the other end keeps the volume above the rest.
    const far = (bone: AutoMovieHumanoidBone): IPoseSweepMotionResult => ({
      rotation: IDENTITY,
      apply: (p: IAutoMovieVector3): IAutoMovieVector3 => (bone === "hips" ? p : { ...p, y: 1000 * p.y }),
    });
    const result = poseBoundSweep(props(binding([["hips"], ["hips", "spine"]]), 1e-6), far);
    assert.ok(!result.success);
    assert.equal(result.errors.length, 1);
    assert.ok((result.errors[0]!.value as number) > 1);
    assert.deepEqual(result.value.spine.points[1], { x: 0, y: 1000, z: 0 });
    for (const knot of result.value.scale!) assert.ok(knot.value > 0, JSON.stringify(knot));
  });

  test("refuses a binding that does not match the spine or stations", (): void => {
    assert.throws(
      () => poseBoundSweep({ ...props(binding([["hips"], ["spine"]])), binding: { points: ["hips"], stations: [["hips"], ["spine"]] } as IAutoMovieSweepBinding }, still),
      /sweep binding needs one bone per spine point/,
    );
    assert.throws(() => poseBoundSweep(props(binding([["hips"]])), still), /sweep binding needs one bone or joint per station/);
  });
});
