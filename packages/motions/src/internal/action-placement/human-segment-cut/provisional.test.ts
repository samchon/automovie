import type { IAutoMovieMotionHumanInterruptRow } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import type { IPrevious } from "./IPrevious";
import { provisional } from "./provisional";

describe("provisional", () => {
  test("returns undefined without a preceding segment and otherwise returns the legalising interrupt row", () => {
    assert.equal(
      provisional({
        subject: "a",
        previous: undefined,
        before: undefined,
        name: "stand",
        family: "stand",
        start: 0,
        accepts: {},
      }),
      undefined,
    );

    const row: IAutoMovieMotionHumanInterruptRow = {
      kind: "inertialize",
      entry: 0,
      window: { start: 0.2, end: 0.8 },
      blend: 0.15,
    };
    const prev: IPrevious = {
      name: "walk",
      offset: 0,
      end: 2,
      motion: { ...prepareHumanPart({}), end: 2, interrupts: { stand: [row] } },
    };
    assert.equal(
      provisional({
        subject: "a",
        previous: prev,
        before: { end: 2 },
        name: "stand",
        family: "stand",
        start: 1,
        accepts: {},
      }),
      row,
    );
    assert.equal(
      provisional({
        subject: "a",
        previous: prev,
        before: { end: 2 },
        name: "stand",
        family: "stand",
        start: 0.1,
        accepts: {},
      }),
      undefined,
    );
  });
});
