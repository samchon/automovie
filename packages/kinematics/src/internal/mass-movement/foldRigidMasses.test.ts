import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedBody,
  IAutoMovieResolvedPieces,
  IAutoMovieRigMass,
  IAutoMovieStagedCurve,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { standCurve } from "../curve-writing/standCurve";
import { drawChain } from "../test/drawChain";
import { stateBodies } from "../test/stateBodies";
import { foldRigidMasses } from "./foldRigidMasses";

const RIG = drawChain("arm", [{ length: 1 }, { length: 1, direction: { x: 0, y: 0, z: 1 } }, { length: 1 }]);
const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** A point at a height in link axes. */
function mass(kilograms: number, height: number, moments: IAutoMovieVector3 = ZERO): IAutoMovieRigMass {
  return { mass: kilograms, centre: { x: 0, y: height, z: 0 }, moments, products: ZERO };
}

const MASSES: readonly IAutoMovieRigMass[] = [mass(2, 0), mass(1, 0.5), mass(3, 0.5), mass(1, 1)];

function body(fixed = false): IAutoMovieResolvedBody {
  return stateBodies({ bodies: [{ rig: RIG, fixed }], statements: [] }).staging.bodies[0]!;
}

/** Curves of the body over seconds, every coordinate still at the values given. */
function pieces(
  interval: IAutoMovieMotionInterval,
  coordinates: readonly (IAutoMovieStagedCurve | null)[] = [null, null, null],
  still: readonly number[] = [0, 0, 0],
): IAutoMovieResolvedPieces {
  return { body: 0, holder: -1, interval, place: null, attitude: null, coordinates, still: Float64Array.from(still) };
}

/** A coordinate with one cubic for each pair of seconds, stated as its value and rate at the first. */
function course(times: readonly number[], cubics: readonly (readonly [number, number])[], terminal?: number): IAutoMovieStagedCurve {
  return {
    kind: "scalar",
    width: 1,
    times: Float64Array.from(times),
    coefficients: Float64Array.from(cubics.flatMap(([value, rate]) => [value, rate, 0, 0])),
    ...(terminal === undefined ? {} : { terminal: Float64Array.of(terminal) }),
  };
}

function fold(own: readonly IAutoMovieResolvedPieces[], interval: IAutoMovieMotionInterval, fixed = false): readonly IAutoMovieRigMass[] {
  return foldRigidMasses(body(fixed), 0, own, interval, MASSES, false);
}

/** The links that still weigh something, with their kilograms. */
function weighed(masses: readonly IAutoMovieRigMass[]): [number, number][] {
  return masses.flatMap(({ mass: kilograms }, link): [number, number][] => kilograms > 0 ? [[link, kilograms]] : []);
}

function near(actual: number, expected: number): void {
  assert.ok(Math.abs(actual - expected) <= 1e-9, `${actual} is not ${expected}`);
}

const SECOND = { start: 0, end: 1 };
const ALL: [number, number][] = [[0, 7]];
const APART: [number, number][] = [[0, 3], [2, 4]];

describe("Masses of links that stay fixed to each other", (): void => {
  test("a chain without a moving joint weighs as one in the frame of its base", (): void => {
    const masses = [...MASSES];
    masses[1] = mass(1, 0.5, { x: 0.1, y: 0.02, z: 0.1 });
    const folded = foldRigidMasses(body(), 0, [pieces(SECOND)], SECOND, masses, false);
    assert.deepEqual(weighed(folded), ALL);
    const [{ centre, moments, products }] = folded as readonly [IAutoMovieRigMass];
    near(centre.x, 0);
    near(centre.y, 8 / 7);
    near(centre.z, 0);
    near(moments.x, 48 / 7 + 0.1);
    near(moments.y, 0.02);
    near(moments.z, 48 / 7 + 0.1);
    for (const value of [products.x, products.y, products.z]) near(value, 0);
    assert.equal(folded.length, MASSES.length);
  });

  test("a joint that moves keeps its link apart, and what hangs rigidly on it folds into it", (): void => {
    const folded = fold([pieces(SECOND, [null, course([0, 1], [[0, 30]]), null])], SECOND);
    assert.deepEqual(weighed(folded), APART);
    near(folded[0]!.centre.y, 1 / 6);
    near(folded[2]!.centre.y, 0.875);
    near(folded[2]!.moments.x, 1.6875);
    near(folded[2]!.moments.y, 0);
    near(folded[2]!.moments.z, 1.6875);
  });

  test("the values that are held, and not those of rest, place the folded links", (): void => {
    const values = Float64Array.of(40, -25, 60);
    const folded = fold([pieces(SECOND, undefined, Array.from(values))], SECOND);
    const swept = AutoMovieKinematicsTreeSweep.sweep({
      rig: body().rig,
      pose: { body: 0, root: { position: ZERO, rotation: { x: 0, y: 0, z: 0, w: 1 } }, values, velocity: null, rates: null },
      want: {},
    });
    assert.ok(swept.success);
    const { frames } = swept.value;
    const sum = [0, 0, 0];
    for (const [link, { mass: kilograms, centre }] of MASSES.entries()) {
      const [px, py, pz, x, y, z, w] = frames.subarray(7 * link, 7 * link + 7);
      // The centre stands on the y axis of its link, so only the second column of the turn counts.
      const at = [px! + centre.y * 2 * (x! * y! - w! * z!), py! + centre.y * (1 - 2 * (x! * x! + z! * z!)), pz! + centre.y * 2 * (y! * z! + w! * x!)];
      for (let axis = 0; axis < 3; ++axis) sum[axis] = sum[axis]! + kilograms * at[axis]!;
    }
    assert.deepEqual(weighed(folded), ALL);
    near(folded[0]!.centre.x, sum[0]! / 7);
    near(folded[0]!.centre.y, sum[1]! / 7);
    near(folded[0]!.centre.z, sum[2]! / 7);
  });

  test("a joint that only rests for a part of the interval does not fold", (): void => {
    const rests = course([0, 0.5, 1], [[0, 0], [0, 30]]);
    assert.deepEqual(weighed(fold([pieces(SECOND, [null, rests, null])], SECOND)), APART);
  });

  test.each([
    ["moved until the interval starts", course([0, 1, 2], [[0, 30], [30, 0]]), { start: 1, end: 2 }],
    ["moves once the interval has ended", course([0, 1, 2], [[0, 0], [0, 30]]), { start: 0, end: 1 }],
    ["jumps where the interval ends", course([0, 1], [[0, 0]], 5), { start: 0, end: 1 }],
    ["is asked at one second without length", course([0, 1, 2], [[30, 0], [30, 0]]), { start: 1, end: 1 }],
  ] as const)("a joint that %s is still within it", (_, curve, interval): void => {
    assert.deepEqual(weighed(fold([pieces({ start: 0, end: 2 }, [null, curve, null])], interval)), ALL);
  });

  test("curves that end where the interval starts say nothing of it", (): void => {
    const before = pieces({ start: 0, end: 1 }, undefined, [0, 30, 0]);
    const within = pieces({ start: 1, end: 2 });
    assert.deepEqual(weighed(fold([before, within], { start: 1, end: 2 })), ALL);
  });

  test.each([
    ["is read past a jump", [pieces({ start: 0, end: 2 }, [null, course([0, 1], [[0, 0]], 5), null])]],
    ["has another value in the second half", [pieces({ start: 0, end: 1 }), pieces({ start: 1, end: 2 }, undefined, [0, 30, 0])]],
    ["comes again", [pieces({ start: 0, end: 2 }, [null, { ...course([0, 1], [[0, 0]]), repeats: { count: 2, rise: new Float64Array(1) } }, null])]],
  ] as const)("a joint that %s does not fold", (_, own): void => {
    assert.deepEqual(weighed(fold(own, { start: 0, end: 2 })), APART);
  });

  test("a link that comes off keeps its own mass, with what hangs on it", (): void => {
    const place = standCurve("place", [0, 0, 0], SECOND);
    const attitude = standCurve("attitude", [0, 0, 0, 1], SECOND);
    const own = { ...pieces(SECOND), parted: [{ link: 2, place, attitude }] };
    assert.deepEqual(weighed(fold([own], SECOND)), APART);
  });

  test("without a fold the masses that came in are returned", (): void => {
    const moving = course([0, 1], [[0, 30]]);
    assert.equal(fold([pieces(SECOND, [moving, moving, moving])], SECOND), MASSES);
    assert.equal(fold([], SECOND), MASSES);
    assert.equal(fold([pieces({ start: 2, end: 3 })], SECOND), MASSES);
    assert.equal(fold([pieces(SECOND)], SECOND, true), MASSES);
  });
});
