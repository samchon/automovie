import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { IAutoMovieGaitTable } from "@automovie/interface";

import type { ILeggedTableReading } from "./ILeggedTableReading";
import { readLeggedTableStrides } from "./readLeggedTableStrides";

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

describe("readLeggedTableStrides", () => {
  test("reads each row's stride length, L = v T, at the body's scale and tempo", () => {
    // Rows at 1 and 2 m/s taking 1.0 and 0.8 s, +-0.1 s; tempo 0.5 adds 0.05 s,
    // and a scale of 2 doubles speed and time: 2 m/s x 2.1 s, 4 m/s x 1.7 s.
    const walk = gait([
      { speed: 1, stride: 1, deviation: 0.1, stance: 0.6 },
      { speed: 2, stride: 0.8, deviation: 0.1, stance: 0.4 },
    ]);
    const strides = readLeggedTableStrides(reading({ walk }, { scale: 2, tempo: 0.5 }), "walk");
    assert.equal(strides.length, 2);
    assert.equal(strides[0]!.speed, 2);
    assert.ok(Math.abs(strides[0]!.length - 4.2) <= 1e-12);
    assert.equal(strides[1]!.speed, 4);
    assert.ok(Math.abs(strides[1]!.length - 6.8) <= 1e-12);
  });
});
