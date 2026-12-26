import type { IAutoMovieFrameReference, IAutoMovieStagingApproach } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { turnBy } from "../test/trial/turnBy";
import { findOpenRoots } from "./findOpenRoots";

test.each<readonly [string, IAutoMovieFrameReference]>([
  ["a stated place", onBody("ground", "floor")],
  ["the place below another thing", { type: "projected", from: onBody("shelf"), onto: ["ground"] }],
])("a thing is not left to its weight while an approach leads it to %s", (_name, place): void => {
  const openOf = (approach: { readonly approach?: IAutoMovieStagingApproach }) => findOpenRoots(timeStaging({
    ...TRIAL_SETTING, id: "landing", end: atMoment("end"),
    bodies: [
      placeGround(),
      placeBody("pad", createBlockRig({
        id: "pad", half: { x: 0.06, y: 0.5, z: 0.1 }, mass: 1,
        sites: [{ id: "bottom", frame: { position: { x: 0, y: -0.5, z: 0 }, rotation: turnBy("z", 180) }, patch: { x: 0.06, z: 0.1 } }],
      }), { place: { position: { x: 0, y: 1, z: 0 }, rotation: TRIAL_ORIGIN.rotation } }),
      placeBody("shelf", createBlockRig({ id: "shelf", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: null, sites: [] }), {
        place: { position: { x: 0, y: 3, z: 0 }, rotation: TRIAL_ORIGIN.rotation },
      }, true),
    ],
    statements: [
      momentAt("begin", 0), momentAt("lifts", 0.4), momentAt("lands", 1), momentAt("end", 1.5),
      meetAt("rests", spanOf(atMoment("lands")), place, onBody("pad", "bottom"), { begin: { over: 0, ...approach } }),
    ],
  })).map(({ body, interval: { start, end } }) => [body, start, end]);
  assert.deepEqual(openOf({}), [[1, 0, 1]]);
  assert.deepEqual(openOf({ approach: { from: atMoment("begin") } }), []);
  assert.deepEqual(openOf({ approach: { from: atMoment("lifts") } }), [[1, 0, 0.4]]);
});
