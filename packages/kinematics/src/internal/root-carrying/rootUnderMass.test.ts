import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedPieces, IAutoMovieStagedCurve } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { standCurve } from "../curve-writing/standCurve";
import type { ITimed } from "../leg-solving/ITimed";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { near } from "../test/trial/near";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { rootUnderMass } from "./rootUnderMass";

test("resuming a spin carries both the length and tangent of the incoming quaternion", (): void => {
  for (const [x, y, z] of [[0, 1 / 64, 0], [-1 / 32, 0, 1 / 64]] as const) {
    const rig = createBlockRig({ id: "rotor", mass: 2, half: { x: 1, y: 0.3, z: 0.2 }, sites: [] });
    withTimed({
      ...TRIAL_SETTING,
      id: "spin",
      end: atMoment("end"),
      bodies: [placeBody("rotor", rig)],
      statements: [momentAt("start", 0), momentAt("cut", 1), momentAt("end", 2)],
    }, (timed: ITimed): void => {
      const interval = { start: 1, end: 2 };
      const centre = standCurve("place", [0, 0, 0], { start: 0, end: 2 });
      const attitude: IAutoMovieStagedCurve = {
        kind: "attitude", width: 4,
        times: Float64Array.of(0, 2),
        coefficients: Float64Array.of(0, x, 0, 0, 0, y, 0, 0, 0, z, 0, 0, 1, 0, 0, 0),
      };
      const entry: IAutoMovieResolvedPieces = {
        interval: { start: 0, end: 2 }, holder: -1, body: 0, place: centre,
        attitude, coordinates: [], still: new Float64Array(),
      };
      const fitted = rootUnderMass(
        { ...timed, begin: timed.schedule.seconds.indexOf(1) },
        [entry],
        {
          body: 0, isLed: true, isAhead: false, until: 2,
          phases: [{ phase: 1, interval, bodies: [0], contacts: [], burdens: [] }],
        },
        [{ phase: 1, interval, bodies: Int32Array.of(0), centre, load: null, mass: 2 }],
        () => false,
      );
      assert.ok(fitted.success, fitted.success ? "" : JSON.stringify(fitted.errors));
      const values = new Float64Array(4);
      const rates = new Float64Array(4);
      AutoMovieGeometryCubicPieceOperations.readStagedCurve(fitted.value.attitude, 1, "right", values, rates);
      // The incoming linear quaternion has nonzero radial and tangential rates here.
      const roundoff: number = 32 * Number.EPSILON;
      for (const [i, value] of [x, y, z, 1].entries()) {
        near(values[i]!, value, roundoff, "component at the cut");
        near(rates[i]!, i === 3 ? 0 : value, roundoff, "component derivative at the cut");
      }
    });
  }
});
