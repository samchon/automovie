import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { IAutoMovieGaitTable } from "@automovie/interface";

import type { ILeggedTableReading } from "./ILeggedTableReading";
import { prepareLeggedTableCall } from "./prepareLeggedTableCall";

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
  { speed: 2.5, stride: 1, deviation: 0, stance: 0.6 },
]);
const TROT_ROWS: IAutoMovieGaitTable.IRow<string>[] = [
  { speed: 1.5, stride: 0.8, deviation: 0, stance: 0.4 },
  { speed: 4, stride: 0.7, deviation: 0, stance: 0.3 },
];

function table(change: IAutoMovieGaitTable.IChange): ILeggedTableReading<Gait, string> {
  const base = reading({ walk: WALK, trot: gait(TROT_ROWS, undefined, change) });
  return { ...base, table: { ...base.table, hysteresis: 0.1 } };
}

describe("prepareLeggedTableCall", () => {
  test("changes up at the point plus the hysteresis, inclusive for a stated speed", () => {
    const call = prepareLeggedTableCall(table({ type: "speed", speed: 2 }));
    assert.equal(call(2.1, 0), 1);
    assert.equal(call(2.09, 0), 0);
  });

  test("changes up strictly past the point for the other rules", () => {
    // Overlap of 0.5-2.5 and 1.5-4 is 1.5-2.5: point 2, boundary 2.1.
    const call = prepareLeggedTableCall(table({ type: "overlap" }));
    assert.equal(call(2.1, 0), 0);
    assert.equal(call(2.11, 0), 1);
  });

  test("keeps the gait in force inside the hysteresis band and changes down below it", () => {
    const call = prepareLeggedTableCall(table({ type: "speed", speed: 2 }));
    assert.equal(call(1.95, 1), 1);
    assert.equal(call(1.9, 1), 1);
    assert.equal(call(1.89, 1), 0);
  });

  test("reads a gait in force before the order's first as the first", () => {
    const call = prepareLeggedTableCall(table({ type: "speed", speed: 2 }));
    assert.equal(call(1, -1), 0);
  });
});
