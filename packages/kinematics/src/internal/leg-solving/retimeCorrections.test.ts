import type { IAutoMovieRig, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { limitsBelowAdded } from "../frame-adding/limitsBelowAdded";
import { layBase } from "../root-carrying/layBase";
import { stretchPhases } from "../schedule-setting/stretchPhases";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import type { IMovement } from "./IMovement";
import { checkMovement } from "./checkMovement";
import { retimeCorrections } from "./retimeCorrections";

// The correction 3t² - 2t³ has acceleration 6 at the start. Two quadratics
// 2t² and 1 - 2(1-t)² meet the same rests in one second at acceleration 4.
// At 1/8 s the correction has reached 11/256. If that value is required,
// the mean with decreasing weight gives a necessary acceleration of 5.5.
for (const mark of ["whole", "split", "other", "asked", "fast"] as const)
  test(`the time needed by a correction follows the stated poses (${mark})`, (): void => {
    const arm = createReachRig("arm", ["x", "y"], 1, 0);
    const rig: IAutoMovieRig = {
      ...arm,
      joints: arm.joints!.map((one) => {
        assert.equal(one.motion.type, "axes");
        return { ...one, motion: { ...one.motion, axes: one.motion.axes.map((axis) => ({ ...axis, speed: 2, acceleration: 5 })) } };
      }),
    };
    const goal = (of: string, at: string, value: number) => goalOnValue({
      id: `want-${at}`, at: atMoment(at), body: "arm", of, axis: "turn", value, spread: 0,
    });
    const fast = mark === "fast";
    withTimed({
      ...TRIAL_SETTING, id: "correction", end: atMoment("end"),
      bodies: [placeBody("arm", rig, {}, true)],
      statements: [
        momentAt("start", 0), momentAt("end", 1),
        ...(mark === "asked" || mark === "other" ? [
          momentAt("inside", 1 / 8),
          mark === "asked" ? goal("h0", "inside", 11 / 256) : goal("h1", "inside", 0),
        ] : []),
        goal("h0", "end", fast ? 3 : 1),
      ],
    }, (timed) => {
      const base = acceptStaged(layBase(timed));
      const curve: IAutoMovieStagedCurve = {
        kind: "scalar", width: 1,
        times: mark === "whole" ? Float64Array.of(0, 1) : Float64Array.of(0, 1 / 8, 1),
        coefficients: fast ? Float64Array.of(0, 3, 0, 0, 3 / 8, 3, 0, 0)
          : mark === "whole" ? Float64Array.of(0, 0, 3, -2)
          : Float64Array.of(0, 0, 3, -2, 11 / 256, 21 / 32, 9 / 4, -2),
      };
      const piece = { ...base.pieces[0]!, coordinates: [curve, null] };
      const movement: IMovement = {
        ...base, pieces: [piece], led: [], masses: [],
        corrections: [{ ...piece, place: null, attitude: null }],
      };
      const { checked } = acceptStaged(checkMovement(timed, movement, null, null));
      const measured = checked.violations.filter(({ of }) => of.type === "limit" && of.field === (fast ? "speed" : "acceleration"));
      assert.equal(Math.max(...measured.map(({ remains }) => remains.value)), 1, "keep the actual violation");
      const below = limitsBelowAdded(timed, movement, measured);
      const retimed = retimeCorrections(timed, movement, below.violations);
      assert.deepEqual(retimed.map(({ remains }) => remains), measured.map(({ remains }) => remains));
      const asked = stretchPhases(timed, retimed, TRIAL_SETTING.tolerance.time);
      if (fast) assert.deepEqual(asked.map(({ bound }) => bound.least), [1.5]);
      else if (mark === "asked") assert.deepEqual(asked.map(({ bound }) => bound.least), [Math.sqrt(5.5 / 5) / 8]);
      else assert.deepEqual(asked, []);
    });
  });
