import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { IAutoMovieGaitTable } from "@automovie/interface";

import type { ILeggedTableReading } from "./ILeggedTableReading";
import { prepareLeggedTableRow } from "./prepareLeggedTableRow";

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
/** Fore 0.6 and hind 0.4 at any speed. */
const DUTIES = (): readonly number[] => [0.6, 0.4];

describe("prepareLeggedTableRow", () => {
  test("gives each foot its touchdown share, 0 read as 1, and its pair's duty", () => {
    const trot = gait(ROWS, { lf: 0, rf: 0.5, lh: 1.5, rh: 0 });
    const row = prepareLeggedTableRow(reading({ trot }), "trot", "left", DUTIES)(1);
    assert.deepEqual(row, [
      { touchdown: 1, duty: 0.6 },
      { touchdown: 0.5, duty: 0.6 },
      { touchdown: 0.5, duty: 0.4 },
      { touchdown: 1, duty: 0.4 },
    ]);
  });

  test("mirrors a leaded gait's phases limb for limb for a right lead", () => {
    const canter = gait(ROWS, { lf: 0.7, rf: 0, lh: 0.4, rh: 0.9 });
    const left = prepareLeggedTableRow(reading({ canter }), "canter", "left", DUTIES)(1);
    const right = prepareLeggedTableRow(reading({ canter }), "canter", "right", DUTIES)(1);
    // The right lead's lf lands where the left lead's rf does, and so on.
    assert.deepEqual(right.map(({ touchdown }) => touchdown), [left[1]!, left[0]!, left[3]!, left[2]!].map(({ touchdown }) => touchdown));
  });

  test("reads a gait without a lead as given for either lead", () => {
    const trot = gait(ROWS, { lf: 0, rf: 0.5, lh: 0.5, rh: 0 });
    assert.deepEqual(
      prepareLeggedTableRow(reading({ trot }), "trot", "right", DUTIES)(1),
      prepareLeggedTableRow(reading({ trot }), "trot", "left", DUTIES)(1),
    );
  });
});
