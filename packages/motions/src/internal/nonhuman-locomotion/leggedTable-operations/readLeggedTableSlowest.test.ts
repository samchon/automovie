import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { IAutoMovieGaitTable } from "@automovie/interface";

import type { ILeggedTableReading } from "./ILeggedTableReading";
import { readLeggedTableSlowest } from "./readLeggedTableSlowest";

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

describe("readLeggedTableSlowest", () => {
  test("reads the slowest row's stride time, shifted by tempo and scaled", () => {
    // (1.2 s - 0.5 x 0.2 s) x 1.5 = 1.65 s.
    const walk = gait([
      { speed: 0.5, stride: 1.2, deviation: 0.2, stance: 0.8 },
      { speed: 1, stride: 1, deviation: 0.1, stance: 0.6 },
    ]);
    const slowest: number = readLeggedTableSlowest(reading({ walk }, { scale: 1.5, tempo: -0.5 }), "walk");
    assert.ok(Math.abs(slowest - 1.65) <= 1e-12);
  });
});
