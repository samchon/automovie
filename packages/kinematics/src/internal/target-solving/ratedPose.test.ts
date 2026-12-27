import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { lineCurve } from "../curve-writing/lineCurve";
import { standCurve } from "../curve-writing/standCurve";
import { layAdded } from "../frame-adding/layAdded";
import { overlayAdded } from "../leg-solving/overlayAdded";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { addOver } from "../test/trial/addOver";
import { atMoment } from "../test/trial/atMoment";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import type { IPosedTarget } from "./IPosedTarget";
import { ratedPose } from "./ratedPose";

const LIFE = { start: 0, end: 4 };

const valueOf = <Value>(result: IAutoMovieStagingResult<Value>): Value => {
  assert.ok(result.success, result.success ? "" : JSON.stringify(result.errors));
  return result.value;
};

describe("The rates from which those of a target are found", (): void => {
  test("a freedom on its way has the rate of the way and that of its addition", (): void => {
    const timed = timeStaging({
      ...TRIAL_SETTING, id: "row", end: atMoment("end"),
      bodies: [placeBody("row", createRowRig("row", ["low", "high"]), {}, true)],
      statements: [
        momentAt("begin", 0), momentAt("end", 4),
        ...["low", "high"].map((hinge) =>
          addOver(`${hinge}-sways`, "row", hinge, spanOf(atMoment("begin"), atMoment("end")), { type: "wave", period: 1, sines: [{ amplitude: 1, phase: 0 }] })),
      ],
    });
    // Both hinges go by 10 degrees a second, and the wave rises by a whole circle a second at 2 s.
    const stated: readonly IAutoMovieResolvedPieces[] = [{
      body: 0, interval: LIFE, holder: -1, place: standCurve("place", [0, 0, 0], LIFE), attitude: standCurve("attitude", [0, 0, 0, 1], LIFE),
      coordinates: [0, 1].map(() => lineCurve("scalar", 0, 4, [0], [40])), still: new Float64Array(2),
    }];
    const added = layAdded(timed, stated, null);
    const target: IPosedTarget = {
      second: 2, statements: [], open: [], roots: [], laid: [], near: { bodies: [] }, starts: () => "given",
      knot: {
        second: 2, asked: [], parts: [],
        pose: { bodies: [{ body: 0, root: TRIAL_ORIGIN, values: Float64Array.of(20, 20), velocity: null, rates: null }] },
      },
    };
    const arrivals = [{ body: 0, freedom: 0, way: Float64Array.of(20), seconds: 2, most: null, paced: null, keyed: false }];
    const [low, high] = valueOf(ratedPose(timed, { pieces: overlayAdded(stated, added), added }, target, arrivals, 1.5)).bodies[0]!.rates!;
    near(low!, (1.5 * 20) / 2 + 2 * Math.PI, 0.5, "the hinge on its way");
    near(high!, 10 + 2 * Math.PI, 0.5, "the other one");
  });
});
