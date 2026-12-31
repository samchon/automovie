import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieResolvedFrameDerived,
  IAutoMovieResolvedFrameFixed,
  IAutoMovieResolvedPieces,
  IAutoMovieRig,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { relateBodies } from "../test/relateBodies";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import type { IMovingPlace } from "./IMovingPlace";
import { movingFrame } from "./movingFrame";

const WHOLE = { start: 0, end: 1 } as const;
/** Kilograms of both bodies. Nothing turns, and each goes evenly by this way in the second. */
const MASSES: readonly [number, number] = [3, 1];
const WAYS: readonly [IAutoMovieVector3, IAutoMovieVector3] = [{ x: 2, y: 0, z: 0 }, { x: 0, y: 0, z: 4 }];
const ALONE: readonly number[] = WAYS.map(AutoMovieGeometryVector3.length);
/** The mean of both ways by their mass, and that of their lengths, which bounds it. */
const TOGETHER: number = Math.hypot((3 * 2) / 4, (1 * 4) / 4);
const TOGETHER_BOUND: number = (3 * 2 + 1 * 4) / 4;

const rigOf = (id: string, mass: number): IAutoMovieRig => ({
  type: "rig", id,
  links: [{
    id: "one", solids: [],
    mass: { mass, centre: { x: 0, y: 0, z: 0 }, moments: { x: 0.1, y: 0.1, z: 0.1 }, products: { x: 0, y: 0, z: 0 } },
  }],
});
const rootOf = (body: number): IAutoMovieResolvedFrameFixed => ({ type: "fixed", body, link: 0, site: -1, transform: TRIAL_ORIGIN });

/** Follow the common mass of some bodies, where the first one leads the second in a relation. */
function follow(bodies: readonly number[], relation: Pick<relateBodies.IRelation, "from" | "lead" | "leadSeconds">): IMovingPlace {
  const { staging, schedule } = relateBodies({
    end: 1, bodies: ["first", "second"].map((id, body) => ({ id, rig: rigOf(id, MASSES[body]!) })),
    relations: [{ id: "holds", a: rootOf(0), b: rootOf(1), ...relation }],
  });
  const frame: IAutoMovieResolvedFrameDerived = {
    type: "derived", rule: { type: "mass", bodies: bodies.map((body) => ["first", "second"][body]!) },
    of: [], bodies: Int32Array.from(bodies), statements: new Int32Array(0), moment: -1,
  };
  const pieces: readonly IAutoMovieResolvedPieces[] = WAYS.map(({ x, y, z }, body) => ({
    body, interval: WHOLE, holder: -1, coordinates: [], still: new Float64Array(0),
    place: lineCurve("place", WHOLE.start, WHOLE.end, [0, 0, 0], [x, y, z]),
    attitude: standCurve("attitude", [0, 0, 0, 1], WHOLE),
  }));
  return movingFrame({ staging, schedule, pieces, tracks: [] }, frame);
}

/** Compare the bound over a part with the speed that is read in it. */
function goes(place: IMovingPlace, [start, end]: readonly [number, number], speed: number, bound: number): void {
  const rates = place.rates(start, end);
  assert.ok(rates !== null && rates !== "shorter", `no bound from ${start} to ${end} s`);
  assert.ok(Math.abs(rates.place[1]! - bound) < 1e-9, `${rates.place[1]} against ${bound} m/s`);
  const seen = place.read((start + end) / 2, "right");
  assert.ok(typeof seen !== "string");
  assert.ok(Math.abs(AutoMovieGeometryVector3.length(seen.velocity.linear) - speed) < 1e-9);
  assert.ok(speed <= rates.place[1]!);
}

describe("The bound of a common mass", (): void => {
  test("it counts a body from the second on at which a relation takes it up, and the way is cut there", (): void => {
    const place: IMovingPlace = follow([0], { from: 0.5, lead: 0.5 });
    assert.ok(place.knots.includes(0.5));
    goes(place, [0, 0.5], ALONE[0]!, ALONE[0]!);
    goes(place, [0.5, 1], TOGETHER, TOGETHER_BOUND);
  });

  test("a body is counted where it carries, so a constant lead decides it", (): void => {
    goes(follow([1], { lead: 0.25 }), [0, 1], TOGETHER, TOGETHER_BOUND);
    goes(follow([1], { lead: 1 }), [0, 1], ALONE[1]!, ALONE[1]!);
  });

  /** A lead that eases from one share to another between two seconds. */
  const leads = (seconds: readonly [number, number], shares: readonly [number, number]): Pick<relateBodies.IRelation, "lead" | "leadSeconds"> => ({
    leadSeconds: seconds, lead: { keys: shares.map((value) => ({ at: { type: "instant", id: "key" }, value })) },
  });

  test("a lead that changes between both sides takes no body up, so the bound holds all along", (): void => {
    goes(follow([1], leads([0, 1], [0.9, 0.1])), [0, 1], TOGETHER, TOGETHER_BOUND);
  });

  test("a lead that leaves or reaches a side has a bound on every part that does not touch this second", (): void => {
    // The second body is alone up to 0.25 s, both count from there on, and both still do behind 0.75 s.
    const leaves: IMovingPlace = follow([1], leads([0.25, 0.75], [1, 0]));
    goes(leaves, [0, 0.25], ALONE[1]!, ALONE[1]!);
    goes(leaves, [0.375, 0.625], TOGETHER, TOGETHER_BOUND);
    goes(leaves, [0.75, 1], TOGETHER, TOGETHER_BOUND);
    // The begin of the first part stands, and the begin of the second one is where the lead starts to go.
    assert.equal(leaves.rates(0, 0.5), "shorter");
    for (const end of [0.75, 0.25 + 1 / 1024]) assert.equal(leaves.rates(0.25, end), null);
    // The first body loses the second one where the lead reaches 0, and every part before that is bounded.
    const reaches: IMovingPlace = follow([0], leads([0.25, 0.75], [1, 0]));
    goes(reaches, [0, 0.625], TOGETHER, TOGETHER_BOUND);
    goes(reaches, [0.75, 1], ALONE[0]!, ALONE[0]!);
    assert.equal(reaches.rates(0.5, 0.75), "shorter");
  });

  test("a mass that counts both sides by itself keeps its bound under any lead", (): void => {
    goes(follow([0, 1], leads([0, 1], [1, 0])), [0, 1], TOGETHER, TOGETHER_BOUND);
  });
});
