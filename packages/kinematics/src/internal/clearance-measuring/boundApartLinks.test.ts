import type {
  IAutoMovieRig,
  IAutoMovieStaging,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { boundLinks } from "../staging-reporting/boundLinks";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { boundApartLinks } from "./boundApartLinks";
import { openContext } from "./openContext";

test("boundApartLinks matches boundLinks distance bit-for-bit on moving bodies", (): void => {
  const rigA: IAutoMovieRig = createBlockRig({ id: "a", half: { x: 0.2, y: 0.2, z: 0.2 }, mass: 1, sites: [] });
  const rigB: IAutoMovieRig = createBlockRig({ id: "b", half: { x: 0.2, y: 0.2, z: 0.2 }, mass: 1, sites: [] });
  const staging: IAutoMovieStaging = {
    ...TRIAL_SETTING,
    id: "apart-parity",
    end: atMoment("end"),
    clearance: { margin: 0.05 },
    bodies: [
      placeBody("a", rigA, { place: TRIAL_ORIGIN }),
      placeBody("b", rigB, { place: { ...TRIAL_ORIGIN, position: { x: 1.5, y: 0.3, z: -0.2 } } }),
    ],
    statements: [momentAt("begin", 0), momentAt("end", 2)],
  };
  const timed = timeStaging(staging);
  const { motion } = openContext({
    staging: timed.staging,
    schedule: timed.schedule,
    pieces: timed.staging.bodies.map((_, body) => ({
      body,
      interval: { start: 0, end: 2 },
      holder: -1,
      place: {
        kind: "place",
        width: 3,
        times: Float64Array.of(0, 2),
        coefficients: Float64Array.of(body === 0 ? 0 : 1.5, 0.1, 0, 0, body === 0 ? 0 : 0.3, 0, 0, 0, body === 0 ? 0 : -0.2, 0, 0, 0),
      },
      attitude: {
        kind: "attitude",
        width: 4,
        times: Float64Array.of(0, 2),
        coefficients: Float64Array.of(0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0),
      },
      coordinates: [],
      still: new Float64Array(0),
    })),
  });
  const ref = boundLinks(motion, [0, 1], { start: 0, end: 2 });
  const fast = boundApartLinks(motion, [0, 1], { start: 0, end: 2 });
  assert.equal(fast(0, 0, 1, 0), ref(0, 0, 1, 0));
});
