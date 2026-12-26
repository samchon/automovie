import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { keepRanges } from "./keepRanges";

test("an unread hinge rests at its stop even for a dip smaller than the pose allowance", (): void => {
  checkDip(false);
});

test("a frame reading sees the hinge inside its stop between solved poses", (): void => {
  checkDip(true);
});

function checkDip(contact: boolean): void {
  withTimed({
    ...TRIAL_SETTING, id: "dip", end: atMoment("end"),
    bodies: [placeBody("arm", createReachRig("arm", ["x"], 1, 0), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      ...(contact ? [{
        type: "relation" as const, id: "touch", meet: "frames" as const,
        a: TRIAL_WORLD, b: onBody("arm", "tip"),
        during: spanOf(atMoment("begin"), atMoment("end")),
      }] : []),
    ],
  }, (timed) => {
    const [piece] = acceptStaged(layBase(timed)).pieces;
    // Both ends are inside. Halfway the hinge dips 0.001 degrees below its stop.
    const curve: IAutoMovieStagedCurve = {
      kind: "scalar", width: 1, times: Float64Array.of(0, 1),
      coefficients: Float64Array.of(-169.999, -0.008, 0.008, 0),
    };
    const [kept] = keepRanges(timed, [{ ...piece!, coordinates: [curve] }]);
    const { times, coefficients } = kept!.coordinates[0]!;
    for (let i: number = 0; i + 1 < times.length; ++i) {
      const { least } = AutoMovieGeometryCubicPieceOperations.cubicRange(
        coefficients, 4 * i, 0, times[i + 1]! - times[i]!,
      );
      assert.ok(least >= -170 - 1e-12, String(least));
    }
  });
}
