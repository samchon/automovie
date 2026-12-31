import type {
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieRigidTransform,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSamplePresent,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsRigAdmission } from "../../services/AutoMovieKinematicsRigAdmission";
import { AutoMovieKinematicsStagedSampling } from "../../services/AutoMovieKinematicsStagedSampling";
import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { acceptStaged } from "../test/acceptStaged";
import { near } from "../test/trial/near";

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function frame(x: number, y: number, z: number): IAutoMovieRigidTransform {
  return { position: { x, y, z }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
}

function fixed(body: number, at: IAutoMovieRigidTransform): IAutoMovieResolvedFrame {
  return { type: "fixed", body, link: body === -1 ? -1 : 0, site: -1, transform: at };
}

/** A frame that a rule makes. Only the fields of the rule that a query reads are given. */
function derived(rule: object, of: readonly IAutoMovieResolvedFrame[], bodies: readonly number[] = []): IAutoMovieResolvedFrame {
  return {
    type: "derived", rule, of, bodies: Int32Array.from(bodies), statements: new Int32Array(), moment: -1,
  } as unknown as IAutoMovieResolvedFrame;
}

function present(frames: readonly number[], velocities: readonly number[] | null): IAutoMovieStagedSamplePresent {
  return {
    type: "present", frames: Float64Array.from(frames), velocities: velocities && Float64Array.from(velocities),
    values: new Float64Array(), rates: null, loose: [], looseSpeeds: null, cells: [],
  };
}

function nearVector(actual: IAutoMovieVector3 | null, expected: IAutoMovieVector3, tolerance: number, what: string): void {
  assert.ok(actual, what);
  for (const axis of ["x", "y", "z"] as const) near(actual[axis], expected[axis], tolerance, `${what} ${axis}`);
}

/** Two balls on a chain. The second one is carried 0.2 of a size in front of its link. */
function chain(size: number): IAutoMovieRig {
  return {
    type: "rig", id: "chain", materials: [{ id: "rubber" }, { id: "leather" }],
    links: [
      { id: "first", mass: null, solids: [{ kind: "sphere", id: "top", material: "leather", radius: 0.1 * size, transform: frame(0, 0, 0) }] },
      { id: "second", mass: null, solids: [{ kind: "sphere", id: "bottom", material: "rubber", radius: 0.1 * size, transform: frame(0, 0, 0.2 * size) }] },
    ],
    joints: [{
      id: "second", parent: "first", child: "second", frame: frame(0, -0.4 * size, 0),
      motion: { type: "axes", axes: [{ id: "turn", motion: "turn", direction: { x: 1, y: 0, z: 0 }, range: null, rest: 0 }] },
    }],
  };
}

describe("Queries on the sample of a staged motion", (): void => {
  test("a nearest query packs a closed surface once across moving poses", () => {
    let reads = 0;
    const rig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: {
      type: "rig", id: "tetra", materials: [{ id: "rock" }],
      links: [{ id: "corner", mass: null, solids: [{
        kind: "mesh", id: "shell", material: "rock", transform: frame(0, 0, 0),
        positions: Float64Array.of(0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1),
        indices: Uint32Array.of(0, 2, 1, 0, 1, 3, 0, 3, 2, 1, 2, 3),
        get closed() { ++reads; return true; },
      }] }],
    } }));
    reads = 0;
    const nearest = AutoMovieKinematicsStagedSampling.prepareNearestSolid(rig);
    const here = (x: number) => nearest(present([x, 0, 0, 0, 0, 0, 1], null), ORIGIN);
    near(here(1)!.distance, 1, 1e-12, "first corner");
    assert.ok(reads > 0);
    reads = 0;
    for (const x of [4, 2, 1]) near(here(x)!.distance, x, 1e-12, "moving corner");
    assert.equal(reads, 0);
  });

  test("a point of a rolling or turning link has the velocity of its circle at every size", (): void => {
    for (const size of [0.001, 1, 1000]) {
      // A wheel that rolls without slip has a still lowest point and a top at twice its speed.
      const wheel = present([0, 0.5 * size, 0, 0, 0, 0, 1], [size, 0, 0, 0, 0, -360 / Math.PI]);
      nearVector(AutoMovieKinematicsStagedSampling.pointVelocity(wheel, 0, ORIGIN), ORIGIN, 1e-12 * size, "lowest point");
      nearVector(AutoMovieKinematicsStagedSampling.pointVelocity(wheel, 0, { x: 0, y: size, z: 0 }), { x: 2 * size, y: 0, z: 0 }, 1e-12 * size, "top");
    }
    // Of two links, the second is read from its own numbers.
    const two = present([9, 9, 9, 0, 0, 0, 1, 0, 1, 0, 0, 0, 0, 1], [7, 7, 7, 7, 7, 7, 1, 0, 0, 0, 90, 0]);
    nearVector(AutoMovieKinematicsStagedSampling.pointVelocity(two, 1, { x: 0.5, y: 1, z: 0 }), { x: 1, y: 0, z: -Math.PI / 4 }, 1e-12, "second link");
    assert.equal(AutoMovieKinematicsStagedSampling.pointVelocity(present([0, 0, 0, 0, 0, 0, 1], null), 0, ORIGIN), null);
  });

  test("a side that a rule makes lies and moves as the links that carry it", (): void => {
    const motion = { bodies: [] };
    // The first body is turned by a quarter about +Y, so its +Z shows to +X.
    const sample = {
      bodies: [
        present([2, 0, 0, 0, Math.SQRT1_2, 0, Math.SQRT1_2], [2, 0, 0, 0, 0, 0]),
        present([0, 4, 0, 0, 0, 0, 1], [-1, 0, 0, 0, 0, 0]),
      ],
    };
    const one: IAutoMovieResolvedFrame = fixed(0, frame(0, 0, 1));
    const other: IAutoMovieResolvedFrame = fixed(1, frame(0, 0, 0));
    const offset = derived({ type: "offset", by: frame(0, 0, 1), shift: { z: 1 } }, [one]);
    const between = derived({ type: "between", members: [{ weight: 3 }, { weight: 1 }] }, [one, other]);
    const rows: readonly (readonly [string, IAutoMovieResolvedFrame, IAutoMovieVector3 | null, number | null])[] = [
      ["fixed", one, { x: 3, y: 0, z: 0 }, 2],
      ["offset", offset, { x: 5, y: 0, z: 0 }, 2],
      ["aimed", derived({ type: "aimed" }, [other, one]), { x: 0, y: 4, z: 0 }, -1],
      ["between", between, { x: 2.25, y: 1, z: 0 }, 1.25],
      ["held", derived({ type: "held" }, [one]), null, 0],
      ["mass", derived({ type: "mass" }, []), null, null],
      ["world", fixed(-1, frame(1, 2, 3)), { x: 1, y: 2, z: 3 }, 0],
    ];
    for (const [name, side, place, speed] of rows) {
      const lies: IAutoMovieVector3 | null = AutoMovieKinematicsStagedSampling.sidePlace(motion, sample, side);
      if (place === null) assert.equal(lies, null, name);
      else nearVector(lies, place, 1e-12, `place of ${name}`);
      const moves: IAutoMovieVector3 | null = AutoMovieKinematicsStagedSampling.sideVelocity(motion, sample, side, ORIGIN);
      if (speed === null) assert.equal(moves, null, name);
      else nearVector(moves, { x: speed, y: 0, z: 0 }, 1e-12, `velocity of ${name}`);
    }
    // A member that is not there leaves no mean of the others.
    const gone = { bodies: [sample.bodies[0]!, { type: "absent" } as const] };
    assert.equal(AutoMovieKinematicsStagedSampling.sidePlace(motion, gone, between), null);
    assert.equal(AutoMovieKinematicsStagedSampling.sideVelocity(motion, gone, between, ORIGIN), null);
  });

  test("a side on a loose part lies in the mean of its points and moves with the nearest one", (): void => {
    const rig = {
      rig: { sites: [{ id: "hem", on: { type: "loose", id: "sheet", points: [{ index: 1, weight: 0.5 }, { index: 2, weight: 0.5 }] } }] },
      sites: [{ id: "hem", link: -1, loose: 0 }], links: [],
    } as unknown as IAutoMovieResolvedRig;
    const motion = { bodies: [{ rig }] } as unknown as Pick<IAutoMovieStagedMotion, "bodies">;
    const state: IAutoMovieStagedSamplePresent = {
      ...present([], null), loose: [Float32Array.of(0, 2, 0, 1, 0, 0, 3, 0, 0)],
      looseSpeeds: [Float32Array.of(9, 0, 0, 0, -4, 0, 0, -1, 0)], cells: [null],
    };
    const hem: IAutoMovieResolvedFrame = { type: "loose", body: 0, site: 0, transform: frame(0, 0, 0) };
    assert.deepEqual(AutoMovieKinematicsStagedSampling.sidePlace(motion, { bodies: [state] }, hem), { x: 2, y: 0, z: 0 });
    assert.deepEqual(AutoMovieKinematicsStagedSampling.sideVelocity(motion, { bodies: [state] }, hem, { x: 1.9, y: 0, z: 0 }), { x: 0, y: -4, z: 0 });
    assert.deepEqual(AutoMovieKinematicsStagedSampling.sideVelocity(motion, { bodies: [state] }, hem, { x: 2.9, y: 0, z: 0 }), { x: 0, y: -1, z: 0 });
    assert.equal(AutoMovieKinematicsStagedSampling.sideVelocity(motion, { bodies: [{ ...state, looseSpeeds: null }] }, hem, ORIGIN), null);
    assert.deepEqual(AutoMovieKinematicsStagedSampling.nearestLoosePoint(state.loose[0], { x: 0, y: 1, z: 0 }), { index: 0, distance: 1 });
    assert.equal(AutoMovieKinematicsStagedSampling.nearestLoosePoint(undefined, ORIGIN), null);
  });

  test("the solid nearest to a point is found wherever its link stands, and carries a projected side", (): void => {
    for (const size of [0.01, 1, 100]) {
      const rig: IAutoMovieResolvedRig = acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: chain(size) }));
      const find: AutoMovieKinematicsStagedSampling.SolidReader = AutoMovieKinematicsStagedSampling.prepareNearestSolid(rig);
      const at = (y: number, z: number): IAutoMovieVector3 => ({ x: 0, y: y * size, z: z * size });
      const upright = present([0, size, 0, 0, 0, 0, 1, 0, 0.6 * size, 0, 0, 0, 0, 1], [1, 0, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0]);
      assert.equal(find(upright, at(1.2, 0))?.solid.id, "top");
      const below: AutoMovieKinematicsStagedSampling.INearestSolid | null = find(upright, at(0.4, 0.2));
      assert.equal(below?.link, 1);
      near(below.distance, 0.1 * size, 1e-9 * size, "distance to the lower ball");
      // Turned by half a turn about X, the lower solid stands behind the axis.
      const turned = present([0, 5 * size, 0, 0, 0, 0, 1, 0, 0.6 * size, 0, 1, 0, 0, 0], null);
      near(find(turned, at(0.6, -0.4))!.distance, 0.1 * size, 1e-9 * size, "distance behind the axis");
      // What is laid onto the surface moves with the link of the solid that lies nearest.
      const laid = derived({ type: "projected" }, [], [0]);
      const motion = { bodies: [{ rig }] } as unknown as Pick<IAutoMovieStagedMotion, "bodies">;
      let searches: number = 0;
      const search: AutoMovieKinematicsStagedSampling.SolidSearch = (): AutoMovieKinematicsStagedSampling.SolidReader => (++searches, find);
      assert.deepEqual(AutoMovieKinematicsStagedSampling.sideVelocity(motion, { bodies: [upright] }, laid, at(1.2, 0), search), { x: 1, y: 0, z: 0 });
      assert.deepEqual(AutoMovieKinematicsStagedSampling.sideVelocity(motion, { bodies: [upright] }, laid, at(0.4, 0.2), search), { x: 0, y: 0, z: 3 });
      assert.equal(searches, 2);
    }
  });

  test("the speed of a body is that of its energy in every attitude", (): void => {
    // A thin rod of 2 m and 3 kg along X whose origin is one end.
    const rod = (known: boolean): IAutoMovieResolvedRig => acceptStaged(AutoMovieKinematicsRigAdmission.admit({ rig: {
      type: "rig", id: "rod", materials: [],
      links: [{ id: "rod", solids: [], mass: known ? {
        mass: 3, centre: { x: 1, y: 0, z: 0 }, moments: { x: 0, y: 1, z: 1 }, products: { x: 0, y: 0, z: 0 },
      } : null }],
    } }));
    const rig: IAutoMovieResolvedRig = rod(true);
    const links = new Map(rig.rig.links.map((link) => [link.id, link]));
    for (const [y, w] of [[0, 1], [Math.SQRT1_2, Math.SQRT1_2]] as const) {
      const sample = present([5, 0, 0, 0, y, 0, w], [0, 0, 0, 0, 90, 0]);
      // The square of the speed is the mean of (w x)^2 over the length: w^2 4 / 3.
      near(AutoMovieKinematicsStagedSampling.bodySpeed(rig, sample)!, Math.PI / Math.sqrt(3), 1e-12, "speed of the rod");
      assert.equal(AutoMovieKinematicsStagedSampling.bodySpeed(rig, sample, links), AutoMovieKinematicsStagedSampling.bodySpeed(rig, sample));
    }
    assert.equal(AutoMovieKinematicsStagedSampling.bodySpeed(rod(false), present([0, 0, 0, 0, 0, 0, 1], [0, 0, 0, 0, 0, 0])), null);
    assert.equal(AutoMovieKinematicsStagedSampling.bodySpeed(rig, present([0, 0, 0, 0, 0, 0, 1], null)), null);
  });

  test.each([16, 32])("zero slopes do not hide a step, held jump or rise over %i passes", (count) => {
    const whole = { start: 0, end: count };
    const at = standCurve("place", [1, 2, 3], whole);
    const turn = standCurve("attitude", [0, 0, 0, 1], whole);
    const one = standCurve("scalar", [3], { start: 0, end: 1 });
    const still = (curve: IAutoMovieStagedMotion["curves"][number], start: number, end: number) =>
      AutoMovieKinematicsStagedSampling.isBodyStillOn({ curves: [at, turn, curve] }, {
        placements: [{ type: "free", interval: whole, place: 0, attitude: 1 }],
        loose: [], coordinates: Int32Array.of(2),
      }, start, end);
    const jumps = {
      ...one, times: Float64Array.of(0, 1, count), coefficients: Float64Array.of(3, 0, 0, 0, 4, 0, 0, 0),
    };
    assert.equal(still(jumps, 0, 0.5), true);
    assert.equal(still(jumps, 1.5, count), true);
    assert.equal(still(jumps, 0, 1), false);
    assert.equal(still(jumps, 1, count), false);
    const held = { ...one, terminal: Float64Array.of(4) };
    assert.equal(still(held, 0, 0.9), true);
    assert.equal(still(held, 0, 1), false);
    for (const rise of [0, 1]) {
      const repeated = { ...one, repeats: { count, rise: Float64Array.of(rise) } };
      assert.equal(still(repeated, 0, count), rise === 0);
      assert.equal(still(repeated, 0.1, 0.9), true);
    }
  });

  test("a body is still only where every curve, loose part, parting and opened lock that touches the time allows it", (): void => {
    const whole = { start: 0, end: 2 };
    const motion: Pick<IAutoMovieStagedMotion, "curves"> = {
      curves: [
        standCurve("place", [1, 2, 3], whole), lineCurve("place", 0, 2, [1, 2, 3], [2, 2, 3]),
        standCurve("attitude", [0, 0, 0, 1], whole), standCurve("scalar", [15], whole), lineCurve("scalar", 1, 2, [15], [30]),
      ],
    };
    type Body = Parameters<typeof AutoMovieKinematicsStagedSampling.isBodyStillOn>[1];
    const placed = (place: number): IAutoMovieStagedBody["placements"] => [{ type: "free", interval: whole, place, attitude: 2 }];
    const body: Body = { placements: placed(0), loose: [], coordinates: Int32Array.of(3, -1) };
    const still = (change: Partial<Body>, start: number, end: number): boolean =>
      AutoMovieKinematicsStagedSampling.isBodyStillOn(motion, { ...body, ...change }, start, end);
    assert.equal(still({}, 0, 2), true);
    assert.equal(still({ placements: [] }, 0, 2), false);
    assert.equal(still({ placements: placed(1) }, 0, 2), false);
    // The coordinate moves only from the first second on.
    const turning = { coordinates: Int32Array.of(4) };
    assert.equal(still(turning, 0, 0.5), true);
    assert.equal(still(turning, 1.2, 1.8), false);
    const late = { interval: { start: 1, end: 2 } };
    for (const change of [
      { loose: [late] }, { parted: [late] }, { opened: [{ second: 1.5 }] },
    ] as unknown as readonly Partial<Body>[]) {
      assert.equal(still(change, 0, 0.5), true);
      assert.equal(still(change, 0, 1.5), false);
    }
  });
});
