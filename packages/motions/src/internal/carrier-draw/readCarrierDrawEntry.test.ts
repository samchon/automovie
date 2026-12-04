import type { IAutoMovieMotionHumanDrawFromCarrier } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

import { readCarrierDrawEntry } from "./readCarrierDrawEntry";

const PARAMS: IAutoMovieMotionHumanDrawFromCarrier = {
  prop: "insert",
  from: {
    prop: "carrier",
    point: "seat",
    aperture: "opening",
    slider: "rail",
    slide: "socket",
  },
};

test("reads the original carrier and keeps the nominated hand", (): void => {
  assert.deepEqual(
    readCarrierDrawEntry({
      params: PARAMS,
      entry: { holds: { right: "insert" } },
    }),
    { prop: "insert", from: PARAMS.from, side: "right" },
  );
  assert.equal(
    readCarrierDrawEntry({
      params: { ...PARAMS, hand: "left" },
      entry: { holds: { left: "insert" } },
    }).side,
    "left",
  );
});

test("refuses a draw when the other hand holds its insert", (): void => {
  assert.throws(
    () =>
      readCarrierDrawEntry({
        params: PARAMS,
        entry: { holds: { left: "insert", right: "cup" } },
      }),
    (error: unknown): boolean =>
      error instanceof AutoMovieMotionHumanRefusal &&
      error.kind === "parameter" &&
      error.axis === "prop" &&
      error.value === "insert" &&
      error.feasible?.kind === "alternatives" &&
      error.feasible.values[0] === "cup",
  );
});

test("requires a named seat and opening on a separate carrier", (): void => {
  for (const from of [
    { ...PARAMS.from, prop: "insert" },
    { ...PARAMS.from, aperture: "" },
    { ...PARAMS.from, point: "" },
  ]) {
    assert.throws(
      () =>
        readCarrierDrawEntry({
          params: { ...PARAMS, from },
          entry: { holds: { right: "insert" } },
        }),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "from" &&
        error.value === from.prop,
    );
  }
});
