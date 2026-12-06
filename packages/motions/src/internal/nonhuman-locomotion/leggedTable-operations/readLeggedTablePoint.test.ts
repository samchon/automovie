import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { IAutoMovieGaitTable } from "@automovie/interface";
import { AutoMovieEngineGravity } from "@automovie/engine";

import type { ILeggedTableReading } from "./ILeggedTableReading";
import { readLeggedTablePoint } from "./readLeggedTablePoint";

type Gait = "walk" | "trot" | "canter";

const QUADRUPED: IAutoMovieGaitTable.ILimb<string, string>[] = [
  { effector: "lf", pair: "fore", side: "left" },
  { effector: "rf", pair: "fore", side: "right" },
  { effector: "lh", pair: "hind", side: "left" },
  { effector: "rh", pair: "hind", side: "right" },
];

/** A gait over the stated rows and touchdown phases, with no bob, nod, fold or lift. */
function gait(
  rows: IAutoMovieGaitTable.IRow<string>[],
  phases: Record<string, number> = { lf: 0, rf: 0.5, lh: 0.5, rh: 0 },
  change?: IAutoMovieGaitTable.IChange,
): IAutoMovieGaitTable.IGait<string, string> {
  return {
    rows,
    phases,
    bob: 0,
    nod: { range: 0, timing: "bob" },
    fold: {},
    lift: {},
    ...(change === undefined ? {} : { change }),
  };
}

/** A quadruped reading over the stated gaits, in their stated order. */
function reading(
  gaits: Partial<Record<Gait, IAutoMovieGaitTable.IGait<string, string>>>,
  over: Partial<ILeggedTableReading<Gait, string>> = {},
): ILeggedTableReading<Gait, string> {
  return {
    table: {
      limbs: QUADRUPED,
      order: Object.keys(gaits) as Gait[],
      gaits,
      reference: 1,
      hysteresis: 0,
      follow: {},
    },
    pairs: ["fore", "hind"],
    quadruped: true,
    scale: 1,
    tempo: 0,
    hip: 1,
    mass: undefined,
    ...over,
  };
}

const WALK = gait([
  { speed: 0.5, stride: 1, deviation: 0, stance: 0.7 },
  { speed: 2, stride: 1, deviation: 0, stance: 0.6 },
]);
const TROT_ROWS: IAutoMovieGaitTable.IRow<string>[] = [
  { speed: 1.5, stride: 0.8, deviation: 0, stance: 0.4 },
  { speed: 4, stride: 0.7, deviation: 0, stance: 0.3 },
];

describe("readLeggedTablePoint", () => {
  test("reads a Froude change point as sqrt(F g h)", () => {
    const trot = gait(TROT_ROWS, undefined, { type: "froude", froude: 0.5 });
    const point: number = readLeggedTablePoint(reading({ walk: WALK, trot }, { hip: 0.8 }), "walk", "trot");
    assert.equal(point, Math.sqrt(0.5 * AutoMovieEngineGravity.STANDARD * 0.8));
  });

  test("scales a mass change point by the body's mass to the rule's exponent", () => {
    // 2 m/s at 100 kg, M^0.25: a 1,600 kg body changes at 2 x 16^0.25 = 4 m/s.
    const trot = gait(TROT_ROWS, undefined, { type: "mass", speed: 2, mass: 100, exponent: 0.25 });
    assert.equal(readLeggedTablePoint(reading({ walk: WALK, trot }, { mass: 1600 }), "walk", "trot"), 4);
  });

  test("scales a stated speed by the body's scale", () => {
    const trot = gait(TROT_ROWS, undefined, { type: "speed", speed: 1.8 });
    assert.equal(readLeggedTablePoint(reading({ walk: WALK, trot }, { scale: 2 }), "walk", "trot"), 3.6);
  });

  test("takes the middle of the two gaits' overlapping speeds", () => {
    // Walk 0.5-2 and trot 1.5-4 overlap on 1.5-2: the point is 1.75.
    const trot = gait(TROT_ROWS, undefined, { type: "overlap" });
    assert.equal(readLeggedTablePoint(reading({ walk: WALK, trot }), "walk", "trot"), 1.75);
  });
});
