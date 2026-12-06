import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { IAutoMovieGaitTable } from "@automovie/interface";

import type { ILeggedTableReading } from "./ILeggedTableReading";
import { readLeggedTableLead } from "./readLeggedTableLead";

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

const ROWS: IAutoMovieGaitTable.IRow<string>[] = [{ speed: 1, stride: 1, deviation: 0, stance: 0.5 }];

describe("readLeggedTableLead", () => {
  test("has no lead when both pairs' feet land half a stride apart", () => {
    const trot = gait(ROWS, { lf: 0, rh: 0, rf: 0.5, lh: 0.5 });
    assert.equal(readLeggedTableLead(reading({ trot }), "trot"), false);
  });

  test("has a lead when a pair's feet land off half a stride by more than the together share", () => {
    // Fore feet 0.3 apart: 0.2 off half a stride, beyond 0.1.
    const canter = gait(ROWS, { lf: 0.7, rf: 0, lh: 0.4, rh: 0.9 });
    assert.equal(readLeggedTableLead(reading({ canter }), "canter"), true);
  });

  test("reads no lead for a body that is not a fore and hind quadruped", () => {
    const canter = gait(ROWS, { lf: 0.7, rf: 0, lh: 0.4, rh: 0.9 });
    assert.equal(readLeggedTableLead(reading({ canter }, { quadruped: false }), "canter"), false);
  });
});
