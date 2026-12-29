import type { IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { timeStaging } from "../test/trial/timeStaging";
import { compareLooks } from "./compareLooks";

describe("compareLooks stable declaration-path matching across list-size changes", (): void => {
  test("inserting an unrelated statement preserves unaffected body cutoffs and remaps statement indices", (): void => {
    const boxA = createBlockRig({ id: "boxA", half: { x: 0.2, y: 0.2, z: 0.2 }, mass: 1, sites: [] });
    const boxB = createBlockRig({ id: "boxB", half: { x: 0.2, y: 0.2, z: 0.2 }, mass: 1, sites: [] });
    const build = (extra: readonly IAutoMovieStagingStatement[]) =>
      timeStaging({
        ...TRIAL_SETTING,
        id: "shifted-look",
        end: atMoment("end"),
        bodies: [
          placeBody("a", boxA, { place: TRIAL_ORIGIN }),
          placeBody("b", boxB, { place: { ...TRIAL_ORIGIN, position: { x: 2, y: 0, z: 0 } } }),
        ],
        statements: [
          momentAt("begin", 0),
          momentAt("mid", 1),
          momentAt("end", 2),
          ...extra,
          goalOnPlace("aim-a", atMoment("mid"), onBody("a"), { x: 0.5, y: 0, z: 0 }),
        ],
      });

    const first = build([]);
    const second = build([
      momentAt("extra-t", 0.5),
      goalOnPlace("extra-b", atMoment("extra-t"), onBody("b"), { x: 2.2, y: 0, z: 0 }),
    ]);

    const likeness = compareLooks(
      { staging: second.staging, schedule: second.schedule, pieces: [] },
      { staging: first.staging, schedule: first.schedule, pieces: [] },
    );

    // Body 0 ("a") is completely unaffected by inserting an extra instant & goal on body 1 ("b").
    assert.equal(likeness.until([0]), Infinity);
    assert.equal(likeness.body(0), true);
    assert.equal(likeness.body(1), true);

    const oldAimIdx = first.staging.statements.findIndex(({ statement }) => statement.id === "aim-a");
    const newAimIdx = second.staging.statements.findIndex(({ statement }) => statement.id === "aim-a");
    assert.notEqual(oldAimIdx, newAimIdx, "statement index must have shifted");
    assert.equal(likeness.oldStatement?.(newAimIdx), oldAimIdx);
    assert.equal(likeness.says(newAimIdx), true);
    assert.equal(likeness.times(newAimIdx), true);

    const extraIdx = second.staging.statements.findIndex(({ statement }) => statement.id === "extra-b");
    assert.equal(likeness.oldStatement?.(extraIdx), -1);
    assert.equal(likeness.says(extraIdx), false);
  });
});
