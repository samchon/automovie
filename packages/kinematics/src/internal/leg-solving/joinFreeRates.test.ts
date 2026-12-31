import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { layStated } from "../root-carrying/layStated";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { addOver } from "../test/trial/addOver";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { overlayAdded } from "./overlayAdded";

function shake(acceleration: number, phase = 0) {
  const timed = timeStaging({
    ...TRIAL_SETTING, id: "gesture", end: atMoment("end"),
    tolerance: { ...TRIAL_SETTING.tolerance, angle: 0.5 },
    bodies: [placeBody("sign", createRowRig("sign", ["bend"], { speed: 720, acceleration }), {
      values: [{ of: "bend", axis: "turn", value: -80 }],
    }, true)],
    statements: [
      momentAt("begin", 0), momentAt("starts", 1), momentAt("stops", 1.8), momentAt("end", 3),
      addOver("shake", "sign", "bend", spanOf(atMoment("starts"), atMoment("stops")),
        { type: "wave", period: 0.8, sines: [{ amplitude: 5, phase }] }),
    ],
  });
  const { stated, added } = layStated(timed);
  const raw = added.pieces[0]!.coordinates[0]!;
  const played = overlayAdded(stated, added, timed)[0]!.coordinates[0]!;
  return { timed, stated, added, raw, played };
}

function sample(curve: IAutoMovieStagedCurve, second: number, side: "left" | "right") {
  const value = new Float64Array(1);
  const rate = new Float64Array(1);
  AutoMovieGeometryCubicPieceOperations.readStagedCurve(curve, second, side, value, rate);
  return { value: value[0]!, rate: rate[0]! };
}

test("a free joint meets both wave tangents outside the stated stroke", () => {
  const { timed, stated, added, raw, played } = shake(7200);
  assert.equal(played.times.length, raw.times.length + 2);
  for (const [second, side] of [[1, "right"], [1.2, "right"], [1.6, "left"], [1.8, "left"],
    [0.9, "right"], [2, "left"]] as const)
    assert.deepEqual(sample(played, second, side), sample(raw, second, side));
  for (const [second, side] of [[1, "left"], [1.8, "right"]] as const) {
    const { value, rate } = sample(played, second, side);
    near(value, -80, 1e-12, "level at the join");
    near(rate, 10 * Math.PI / 0.8, 1e-10, "analytic tangent");
    assert.equal(sample(raw, second, side).rate, 0);
  }
  for (const i of [1, played.times.length - 3]) {
    const h = played.times[i + 1]! - played.times[i]!;
    const a = 2 * played.coefficients[4 * i + 2]!;
    const b = a + 6 * h * played.coefficients[4 * i + 3]!;
    assert.ok(Math.max(Math.abs(a), Math.abs(b)) <= 7200);
  }
  assert.equal(overlayAdded(stated, added, { ...timed, begin: 1 })[0]!.coordinates[0], raw);
});

test("a free joint preserves jumps without room or with a stated displacement", () => {
  for (const { raw, played } of [shake(200), shake(7200, 0.25)]) assert.equal(played, raw);
});
