import { AutoMovieGeometryQuaternion, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieResolvedFrame,
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieRigSolid,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import type { RateBound } from "../mass-movement/RateBound";
import { stateBodies } from "../test/stateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import type { IMovingPlace } from "./IMovingPlace";
import { movingFrame } from "./movingFrame";

const { length, subtract } = AutoMovieGeometryVector3;
const { normalize, rotateVector } = AutoMovieGeometryQuaternion;
const at = (x: number, y: number, z: number): IAutoMovieVector3 => ({ x, y, z });
const turned = (x: number, y: number, z: number): IAutoMovieQuaternion => normalize({ x, y, z, w: 1 });
const NAME = { type: "world", place: TRIAL_ORIGIN } as const;
const ALONG: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(at(0.1, -1, 0.2));

/** The seconds of the one cubic that each body follows. */
const WHOLE: number = 0.25;

/** A place and an attitude at the begin and at the end. */
interface IWay {
  readonly place: readonly [IAutoMovieVector3, IAutoMovieVector3];
  readonly attitude: readonly [IAutoMovieQuaternion, IAutoMovieQuaternion];
}
const FIRST: IWay = { place: [at(0.15, 2.5, -0.2), at(0.25, 2.43, -0.03)], attitude: [turned(0.2, 0.5, -0.1), turned(0.22, 0.47, -0.08)] };
const SECOND: IWay = { place: [at(1, 0.4, 0), at(0.9, 0.5, 0.1)], attitude: [turned(-0.1, 0.3, 0.2), turned(-0.07, 0.32, 0.16)] };
const TARGET: IWay = { place: [at(0, 0, 0), at(-0.05, 0.12, 0.02)], attitude: [turned(0, 0, 0), turned(0.03, 0.06, -0.04)] };

const rigOf = (id: string, solids: readonly IAutoMovieRigSolid[]): IAutoMovieRig => ({
  type: "rig", id, materials: [{ id: "wood", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
  links: [{ id: "one", mass: null, solids }],
});

/**
 * Follow a frame through one cubic of each body: two without a solid, 0 and 1, and the one that is met, 2. A ground
 * is stated in the world, so its body stays.
 */
function follow(
  frame: IAutoMovieResolvedFrame,
  solids: readonly IAutoMovieRigSolid[] = [],
  ways: readonly IWay[] = [FIRST, SECOND, TARGET],
): IMovingPlace {
  const stays: boolean = solids.some(({ kind }) => kind === "terrain");
  const { staging, seconds } = stateBodies({
    bodies: ["first", "second", "target"].map((id, body) => ({ rig: rigOf(id, body === 2 ? solids : []), fixed: stays && body === 2 })),
    statements: [],
  });
  const pieces: readonly IAutoMovieResolvedPieces[] = ways.slice(0, stays ? 2 : 3).map(({ place, attitude }, body) => ({
    body, interval: { start: 0, end: WHOLE }, holder: -1, coordinates: [], still: new Float64Array(0),
    place: lineCurve("place", 0, WHOLE, ...rows(place.map(({ x, y, z }) => [x, y, z]))),
    attitude: lineCurve("attitude", 0, WHOLE, ...rows(attitude.map(({ x, y, z, w }) => [x, y, z, w]))),
  }));
  return movingFrame({ staging, schedule: { seconds, phases: [], missed: [] }, pieces, tracks: [] }, frame);
}
const rows = ([from, to]: readonly number[][]): [number[], number[]] => [from!, to!];
const rootOf = (body: number): IAutoMovieResolvedFrameFixed => ({ type: "fixed", body, link: 0, site: -1, transform: TRIAL_ORIGIN });
const between = (weights: readonly [number, number]): IAutoMovieResolvedFrameDerived => ({
  type: "derived", rule: { type: "between", members: weights.map((weight) => ({ frame: NAME, weight })) },
  of: [rootOf(0), rootOf(1)], bodies: new Int32Array(), statements: new Int32Array(), moment: -1,
});
const laid = (direction?: IAutoMovieVector3): IAutoMovieResolvedFrameDerived => ({
  type: "derived", rule: { type: "projected", from: NAME, onto: ["target"], ...(direction && { direction }) },
  of: [rootOf(0)], bodies: Int32Array.of(2), statements: new Int32Array(), moment: -1,
});
const solid = { id: "solid", material: "wood", transform: { position: at(0.1, -0.05, 0.2), rotation: turned(0.1, 0, 0.2) } };
const box = (id: string, y: number, half: IAutoMovieVector3): IAutoMovieRigSolid =>
  ({ ...solid, id, kind: "box", halfExtents: half, transform: { ...TRIAL_ORIGIN, position: at(0, y, 0) } });
const ground = (rule: Extract<IAutoMovieRigSolid, { readonly kind: "terrain" }>["ground"]["rule"]): IAutoMovieRigSolid => ({
  kind: "terrain", id: "ground", material: "wood",
  ground: { kind: "ground", spaceId: "field", surfaceId: "floor", key: "floor", rule, boundary: [{ x: -9, z: -9 }, { x: 9, z: -9 }, { x: 9, z: 9 }, { x: -9, z: 9 }], holes: [] },
});

/** The first part from the begin that has a bound, by halves. */
function firstBound(way: IMovingPlace, label: string): { readonly seconds: number; readonly rates: Exclude<RateBound, "shorter" | null> } {
  for (let seconds: number = WHOLE; seconds > WHOLE / 1024; seconds /= 2) {
    const rates: RateBound = way.rates(0, seconds);
    assert.ok(rates !== null, `${label} has no bound`);
    if (rates !== "shorter") return { seconds, rates };
  }
  throw new Error(`${label} has no bound over ${WHOLE / 1024} s.`);
}

/**
 * Compare a bound with readings of the frame.
 *
 * A difference of order `k` over even steps is `step^k` times a mean of the rate of that order between them, so
 * it never exceeds a true bound of this rate. Just the rounding of the readings is added.
 */
function staysBelow(way: IMovingPlace, label: string): void {
  const { seconds, rates } = firstBound(way, label);
  const steps: number = 8;
  const step: number = seconds / steps;
  const readings = Array.from({ length: steps + 1 }, (_, index) => {
    const seen = way.read(index * step, index === steps ? "left" : "right");
    assert.ok(typeof seen !== "string", `${label}: ${JSON.stringify(seen)}`);
    return seen.at;
  });
  const rowsOf: readonly { readonly bound: Float64Array; readonly values: readonly IAutoMovieVector3[] }[] = [
    { bound: rates.place, values: readings.map(({ position }) => position) },
    ...[at(1, 0, 0), at(0, 1, 0), at(0, 0, 1)].map((axis) => ({
      bound: rates.turn, values: readings.map(({ rotation }) => rotateVector(rotation, axis)),
    })),
  ];
  for (const { bound, values } of rowsOf) {
    let row: readonly IAutoMovieVector3[] = values;
    let scale: number = 1;
    for (let order: number = 0; order <= 4; ++order) {
      const greatest: number = Math.max(...row.map(length)) / scale;
      assert.ok(greatest <= bound[order]! + 1e-13 / scale, `${label}, order ${order}: ${greatest} above ${bound[order]}`);
      row = row.slice(1).map((one, index) => subtract(one, row[index]!));
      scale *= step;
    }
  }
}

describe("The bound of a frame that a rule makes", (): void => {
  test("no rate of a frame between two others exceeds it", (): void => {
    for (const weights of [[1, 1], [1, 3], [0.2, 1]] as const) staysBelow(follow(between(weights)), `weights ${weights.join(" and ")}`);
  });

  test("a frame between equal ones is bounded within twice the rates that they have", (): void => {
    const own = follow(rootOf(0)).rates(0, WHOLE / 8);
    const mean = follow(between([1, 1]), [], [FIRST, FIRST, TARGET]).rates(0, WHOLE / 8);
    assert.ok(own !== null && own !== "shorter" && mean !== null && mean !== "shorter");
    for (const [name, one, other] of [["place", own.place, mean.place], ["turn", own.turn, mean.turn]] as const)
      assert.ok(other[1]! > 0 && other[1]! <= 2 * one[1]!, `${name}: ${other[1]} for ${one[1]}`);
  });

  test("where two attitudes lead alike nothing bounds the frame between them, and one that leads settles it", (): void => {
    const opposite: IWay = { place: SECOND.place, attitude: [{ x: 1, y: 0, z: 0, w: 0 }, { x: 1, y: 0, z: 0, w: 0 }] };
    const stands: IWay = { place: FIRST.place, attitude: [turned(0, 0, 0), turned(0, 0, 0)] };
    const ways: readonly IWay[] = [stands, opposite, TARGET];
    assert.equal(follow(between([1, 1]), [], ways).rates(0, WHOLE / 8), null);
    staysBelow(follow(between([1, 2]), [], ways), "one that leads");
  });

  test("no rate of a frame laid onto a plane or a round face exceeds it", (): void => {
    const solids: Readonly<Record<string, readonly IAutoMovieRigSolid[]>> = {
      ball: [{ ...solid, kind: "sphere", radius: 0.9 }],
      capsule: [{ ...solid, kind: "capsule", radius: 0.7, halfLength: 0.3 }],
      drum: [{ ...solid, transform: { ...solid.transform, rotation: turned(0.8, 0, 0.1) }, kind: "cylinder", radius: 0.7, halfLength: 0.8 }],
      box: [{ ...solid, kind: "box", halfExtents: at(1, 0.5, 1) }],
      slope: [ground({ kind: "plane", originHeight: 0, slopeX: 0.2, slopeZ: 0.1 })],
      stack: [box("low", 0, at(1, 0.5, 1)), box("high", 1, at(1, 0.25, 1))],
    };
    for (const [name, list] of Object.entries(solids)) staysBelow(follow(laid(ALONG), list), name);
  });

  test("a projected heading that vanishes leaves the landing position bounded", () => {
    const vertical = turned(1, 0, 0);
    const way = follow(laid(), [ground({ kind: "plane", originHeight: 0, slopeX: 0, slopeZ: 0 })], [
      { ...FIRST, attitude: [vertical, vertical] }, SECOND, TARGET,
    ]);
    const { rates } = firstBound(way, "vertical heading");
    assert.ok(rates.place.every(Number.isFinite));
    assert.equal(rates.turn[1], Infinity);
  });

  test("a part over which the line leaves its face has no bound, however short it is", (): void => {
    // The start passes the rim at 1 m in the middle, and a lower and wider box lies below.
    const rest: readonly [IAutoMovieQuaternion, IAutoMovieQuaternion] = [turned(0, 0, 0), turned(0, 0, 0)];
    const ways: readonly IWay[] = [
      { place: [at(0.9, 2.5, 0), at(1.1, 2.5, 0)], attitude: rest }, SECOND, { place: [at(0, 0, 0), at(0, 0, 0)], attitude: rest },
    ];
    const way: IMovingPlace = follow(laid(), [box("high", 1, at(1, 0.25, 1)), box("low", 0, at(2, 0.5, 2))], ways);
    const middle: number = WHOLE / 2;
    const heightAt = (second: number): number => {
      const seen = way.read(second, "right");
      assert.ok(typeof seen !== "string");
      return seen.at.position.y;
    };
    for (let half: number = middle; half > 1e-6; half /= 4) {
      assert.ok(heightAt(middle - 0.9 * half) > 1.2 && heightAt(middle + 0.9 * half) < 0.6);
      const rates: RateBound = way.rates(middle - half, middle + half);
      assert.ok(rates === null || rates === "shorter", `${2 * half} s around the rim`);
    }
    // Away from the rim both boxes bound the frame.
    for (const start of [0, WHOLE - WHOLE / 64]) {
      const rates: RateBound = way.rates(start, start + WHOLE / 64);
      assert.ok(rates !== null && rates !== "shorter", `from ${start} s`);
    }
  });

  test("a surface without a face that the line can name has no bound", (): void => {
    const grid: IAutoMovieRigSolid = ground({
      kind: "heightfield", originX: -8, originZ: -8, spacingX: 4.1, spacingZ: 4.1, columns: 5, rows: 5,
      samples: Array.from({ length: 25 }, (_, one) => ((one * 7) % 11) / 10),
    });
    const way: IMovingPlace = follow(laid(ALONG), [grid]);
    assert.ok(typeof way.read(0, "right") !== "string");
    for (const seconds of [WHOLE, WHOLE / 1024]) assert.equal(way.rates(0, seconds), null);
  });
});
