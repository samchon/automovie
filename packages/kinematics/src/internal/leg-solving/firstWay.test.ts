import assert from "node:assert/strict";
import { test } from "vitest";

import { layBase } from "../root-carrying/layBase";
import { acceptStaged } from "../test/acceptStaged";
import { evaluateStagedCurve } from "../test/evaluateStagedCurve";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { withTimed } from "../test/trial/withTimed";
import { firstWay } from "./firstWay";

test("a delayed root approach keeps its earlier position and heading through departure", () => {
  const rig = createBlockRig({ id: "block", mass: 1, half: { x: 0.1, y: 0.1, z: 0.1 }, sites: [] });
  for (const delayed of [false, true]) {
    withTimed({
      ...TRIAL_SETTING, id: "turn", end: atMoment("end"),
      bodies: [placeBody("box", rig)],
      statements: [
        momentAt("first", 0.25), momentAt("depart", 0.5), momentAt("end", 1),
        goalOnPlace("there", atMoment("first"), onBody("box"), { x: 0.25, y: 0, z: 0 }),
        {
          type: "goal", id: "turn", when: { type: "moment", at: atMoment("end") },
          aim: { type: "frame", frame: onBody("box"), in: TRIAL_WORLD,
            hold: { x: { type: "held", value: 1 }, turnY: { type: "held", value: 12 } } },
          ...(delayed && { approach: { from: atMoment("depart") } }),
        },
      ],
    }, (timed) => {
      const { stated } = acceptStaged(firstWay(timed, {
        ...acceptStaged(layBase(timed)), led: [], corrections: [], masses: [],
      }, 0));
      const { place, attitude } = stated[0]!;
      assert.equal(evaluateStagedCurve(place, 0.25)[0], 0.25);
      assert.equal(evaluateStagedCurve(place, 0.5)[0], delayed ? 0.25 : 0.5);
      assert.equal(evaluateStagedCurve(attitude, 0.5)[1] === 0, delayed);
      assert.equal(evaluateStagedCurve(place, 0.75)[0], delayed ? 0.625 : 0.75);
      assert.ok(evaluateStagedCurve(attitude, 1)[1]! > 0.1);
    });
  }
});
