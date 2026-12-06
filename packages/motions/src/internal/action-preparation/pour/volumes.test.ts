import type { IAutoMovieMotionHumanPour } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "node:test";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { volumes } from "./volumes";

/** A pour of 200 of 330 ml from a bottle into a glass holding 50 of 250 ml. */
const POUR: IAutoMovieMotionHumanPour.IParams = {
  source: "bottle",
  target: "glass",
  tilt: 1.2,
  gap: 0.05,
  timing: { approach: 0.6, tip: 0.4, flow: 1.5, right: 0.4, retreat: 0.6 },
  transferMl: 200,
  sourceMl: 330,
  targetMl: 50,
  capacityMl: 250,
};

/** The pour with some volumes changed. */
function pour(
  fills: Partial<Pick<IAutoMovieMotionHumanPour.IParams, "transferMl" | "sourceMl" | "targetMl" | "capacityMl">>,
): IAutoMovieMotionHumanPour.IParams {
  return { ...POUR, ...fills };
}

test("admits a transfer the source holds into a recipient filled within its capacity", () => {
  volumes(pour({}));
  // The whole source, and a recipient filled to the brim before the pour.
  volumes(pour({ transferMl: 330 }));
  volumes(pour({ targetMl: 250 }));
  volumes(pour({ targetMl: 0 }));
});

test("refuses on transferMl every volume the pour cannot hold", () => {
  for (const params of [
    pour({ transferMl: 0 }),
    pour({ transferMl: 331 }),
    pour({ targetMl: -1 }),
    pour({ capacityMl: 0 }),
    pour({ targetMl: 251 }),
  ])
    assert.throws(
      () => volumes(params),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "parameter" &&
        error.axis === "transferMl" &&
        error.value === params.transferMl,
    );
});
