import type { IAutoMovieMotionInterval, IAutoMovieResolvedPieces } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import { atMoment } from "../test/trial/atMoment";
import { createDrive } from "../test/trial/createDrive";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { standsOver } from "./standsOver";

test("a body stands while neither it nor what bears it moves", (): void => {
  const { staging } = timeStaging(createDrive([
    { type: "relation", id: "carries", during: spanOf(atMoment("begin"), atMoment("end")), a: onBody("cart", "top"), b: onBody("crate", "under"), meet: "frames", hold: {} },
  ]));
  const carries: number = staging.statements.findIndex(({ statement }) => statement.type === "relation");
  const life: IAutoMovieMotionInterval = { start: 0, end: 4 };
  const pieces: readonly IAutoMovieResolvedPieces[] = staging.bodies.map(({ id }, body) => ({
    body, interval: life, holder: id === "crate" ? carries : -1, coordinates: [], still: new Float64Array(0),
    attitude: standCurve("attitude", [0, 0, 0, 1], life),
    // The cart goes 1 m in 2 s and stands from then on.
    place: id !== "cart" ? standCurve("place", [1, 0, 0], life) : {
      kind: "place", width: 3, times: Float64Array.of(0, 2, 4),
      coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0.5, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
    },
  }));
  const stands = (name: string, start: number, end: number): boolean =>
    standsOver(staging, pieces, [staging.bodies.findIndex(({ id }) => id === name)], { start, end });
  assert.deepEqual([stands("box", 0, 4), stands("cart", 0, 4), stands("cart", 1, 3), stands("cart", 2, 4)], [true, false, false, true]);
  assert.deepEqual([stands("crate", 0, 4), stands("crate", 1, 3), stands("crate", 2, 4)], [false, false, true]);
  // Behind its last second nothing says where a body is.
  assert.equal(stands("box", 3, 5), false);
});
