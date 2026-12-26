import type { IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { needsSolids } from "./needsSolids";

function makeStaging(more: Partial<IAutoMovieStaging> = {}): IAutoMovieStaging {
  const rigA = createBlockRig({ id: "a", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  const rigB = createBlockRig({ id: "b", half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 1, sites: [] });
  return {
    ...TRIAL_SETTING,
    id: "needs-solids",
    end: atMoment("end"),
    bodies: [
      placeBody("a", rigA, { place: TRIAL_ORIGIN }, true),
      placeBody("b", rigB, { place: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.2, z: 0 } } }),
    ],
    statements: [
      momentAt("begin", 0),
      momentAt("end", 2),
      meetAt("touch", spanOf(atMoment("begin")), onBody("a"), onBody("b")),
    ],
    ...more,
  };
}

describe("needsSolids", (): void => {
  test("returns false when clearance is null and no meeting or rig relation exists, and true with clearance or meeting", (): void => {
    assert.equal(needsSolids(timeStaging(makeStaging()).staging), false);
    assert.equal(needsSolids(timeStaging(makeStaging({ clearance: { margin: 0.05 } })).staging), true);
    const withMeeting = makeStaging({
      statements: [
        momentAt("begin", 0),
        momentAt("end", 2),
        {
          type: "meeting",
          id: "solid",
          during: spanOf(atMoment("begin")),
          a: { bodies: ["a"] },
          b: { bodies: ["b"] },
          law: { type: "solid" },
        },
      ],
    });
    assert.equal(needsSolids(timeStaging(withMeeting).staging), true);
  });
});
