import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieQuaternion, IAutoMovieSweep, IAutoMovieSweepBinding, IAutoMovieVector3 } from "@automovie/interface";

import type { IBoneMotion } from "./IBoneMotion";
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

/** Stations that the named joints turn in equal shares. */
function binding(stations: readonly (readonly string[])[]): IAutoMovieSweepBinding {
  return {
    points: ["chassis", "mast"],
    stations: stations.map((joints) => joints.map((joint) => ({ joint, weight: 1 }))),
  };
}

function still(): IBoneMotion {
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
    const motion = (bone: string): IBoneMotion =>
      bone === "chassis"
        ? { rotation: quarter, apply: (p: IAutoMovieVector3): IAutoMovieVector3 => ({ ...p, x: p.x + 1 }) }
        : { rotation: IDENTITY, apply: (p: IAutoMovieVector3): IAutoMovieVector3 => ({ ...p, z: p.z + 2 }) };
    const posed: IAutoMovieSweep = pose(props(binding([["chassis"], ["mast"]])), motion);
    assert.deepEqual(posed.spine.points, [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 2 }]);
    const n: IAutoMovieVector3 = posed.spine.normal;
    assert.ok(Math.abs(n.x) <= 1e-15 && Math.abs(n.y) <= 1e-15 && Math.abs(n.z + 1) <= 1e-15, JSON.stringify(n));
    assert.equal(posed.stations.length, 2);
    assert.equal(posed.scale, undefined);
  });

  test("a still pose gives joint and single stations the rest section rotation", (): void => {
    const single: IAutoMovieSweep = pose(props(binding([["chassis"], ["mast"]])), still);
    const joint: IAutoMovieSweep = pose(props(binding([["chassis", "mast"], ["mast"]])), still);
    assert.deepEqual(single.spine, SWEEP.spine);
    for (const key of ["x", "y", "z", "w"] as const)
      assert.ok(Math.abs(single.stations[0]!.rotation![key] - joint.stations[0]!.rotation![key]) <= 1e-15, key);
  });

  test("three joints turn a station by their shares, one that slides like any other", (): void => {
    // Quarter turns about y of "a" and "b", against "slide", which only moves.
    const s: number = Math.SQRT1_2;
    const motion = (joint: string): IBoneMotion =>
      joint === "slide"
        ? { rotation: IDENTITY, apply: (p: IAutoMovieVector3): IAutoMovieVector3 => ({ ...p, x: p.x + 0.2 }) }
        : { rotation: { x: 0, y: s, z: 0, w: s }, apply: (p: IAutoMovieVector3): IAutoMovieVector3 => p };
    const bound: IAutoMovieSweepBinding = {
      points: ["slide", "slide"],
      stations: [
        [{ joint: "slide", weight: 1 }],
        [{ joint: "a", weight: 1 }, { joint: "b", weight: 1 }, { joint: "slide", weight: 2 }],
      ],
    };
    const posed: IAutoMovieSweep = pose(props(bound), motion);
    assert.deepEqual(posed.spine.points, [{ x: 0.2, y: 0, z: 0 }, { x: 0.2, y: 1, z: 0 }]);
    const { x, y, z, w }: IAutoMovieQuaternion = posed.stations[1]!.rotation!;
    const rest: IAutoMovieQuaternion = posed.stations[0]!.rotation!;
    // The turn from the station at rest: two shares of (s, s) and two of (0, 1) make the slope s / (s + 1).
    const turnW: number = w * rest.w + x * rest.x + y * rest.y + z * rest.z;
    assert.ok(Math.abs(Math.abs(turnW) - (1 + s) / Math.sqrt((1 + s) ** 2 + s ** 2)) <= 1e-15, String(turnW));
  });

  test("volume preservation settles a joint at the rest volume for a still pose", (): void => {
    const kept: IAutoMovieSweep = pose(props(binding([["chassis", "mast"], ["mast"]]), 1e-6), still);
    assert.ok(kept.scale !== undefined && kept.scale.length > 0);
    for (const knot of kept.scale) assert.ok(Math.abs(knot.value - 1) <= 1e-6, JSON.stringify(knot));
    // Without a joint there is nothing to settle.
    assert.equal(pose(props(binding([["chassis"], ["mast"]]), 1e-6), still).scale, undefined);
  });

  test("brings the nearest sweep with the miss where the joints cannot keep the volume", (): void => {
    // The only joint stands at the free end. The spine is drawn out to 1,000 times its length, and
    // however far that joint closes, the section at the other end keeps the volume above the rest.
    const far = (bone: string): IBoneMotion => ({
      rotation: IDENTITY,
      apply: (p: IAutoMovieVector3): IAutoMovieVector3 => (bone === "chassis" ? p : { ...p, y: 1000 * p.y }),
    });
    const result = poseBoundSweep(props(binding([["chassis"], ["chassis", "mast"]]), 1e-6), far);
    assert.ok(!result.success);
    assert.equal(result.errors.length, 1);
    assert.ok((result.errors[0]!.value as number) > 1);
    assert.deepEqual(result.value.spine.points[1], { x: 0, y: 1000, z: 0 });
    for (const knot of result.value.scale!) assert.ok(knot.value > 0, JSON.stringify(knot));
  });

  test("returns findings for a mismatched binding and keeps the last station frame", (): void => {
    const quarter: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };
    const turned = (bone: string): IBoneMotion =>
      bone === "chassis"
        ? { rotation: quarter, apply: (p: IAutoMovieVector3): IAutoMovieVector3 => ({ ...p, x: p.x + 1 }) }
        : { rotation: IDENTITY, apply: (p: IAutoMovieVector3): IAutoMovieVector3 => p };
    const shortPoints = poseBoundSweep(
      { ...props(binding([["chassis"], ["mast"]])), binding: { ...binding([["chassis"], ["mast"]]), points: ["chassis"] } },
      turned,
    );
    assert.ok(!shortPoints.success);
    assert.match(shortPoints.errors[0]!.reason, /sweep binding needs one joint per spine point/);
    assert.deepEqual(shortPoints.value.spine.points, [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }]);

    const shortStations = poseBoundSweep(props(binding([["chassis"]])), turned);
    assert.ok(!shortStations.success);
    assert.match(shortStations.errors[0]!.reason, /sweep binding needs the joints of every station/);
    assert.deepEqual(shortStations.value.stations[1]!.rotation, shortStations.value.stations[0]!.rotation);
  });

  test("returns findings from compileSweepResult instead of throwing on collapsed spines or warnings", (): void => {
    const collapsedRest: IAutoMovieSweep = {
      ...SWEEP,
      spine: { points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }], normal: { x: 1, y: 0, z: 0 } },
    };
    const restFailed = poseBoundSweep(
      { sweep: collapsedRest, binding: binding([["chassis"], ["mast"]]), rest: [], posed: [] },
      still,
    );
    assert.ok(!restFailed.success);
    assert.match(restFailed.errors[0]!.reason, /coincide/);

    const collapseToOrigin = (): IBoneMotion => ({
      rotation: IDENTITY,
      apply: (): IAutoMovieVector3 => ({ x: 0, y: 0, z: 0 }),
    });
    const posedFailed = poseBoundSweep(
      props(binding([["chassis"], ["chassis", "mast"]]), 1e-6),
      collapseToOrigin,
    );
    assert.ok(!posedFailed.success);
    assert.match(posedFailed.errors[0]!.reason, /coincide/);
    assert.deepEqual(posedFailed.value.spine.points, [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }]);

    const foldedSweep: IAutoMovieSweep = {
      ...SWEEP,
      spine: {
        points: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 0 }],
        normal: { x: 1, y: 0, z: 0 },
      },
    };
    const folded = poseBoundSweep(
      {
        sweep: foldedSweep,
        binding: { points: ["chassis", "mast", "chassis"], stations: [[{ joint: "chassis", weight: 1 }], [{ joint: "mast", weight: 1 }]] },
        rest: [],
        posed: [],
      },
      still,
    );
    assert.ok(folded.success);
    assert.ok((folded.warnings?.length ?? 0) > 0);
    assert.match(folded.warnings![0]!.reason, /doubles back/);
  });
});
