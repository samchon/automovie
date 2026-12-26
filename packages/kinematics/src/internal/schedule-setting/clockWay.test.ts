import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { TRIAL_WORLD } from "../test/trial/TRIAL_WORLD";
import { atMoment } from "../test/trial/atMoment";
import { baseOf } from "../test/trial/baseOf";
import { createRowRig } from "../test/trial/createRowRig";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { clockWay } from "./clockWay";

test("a clock over one statement knows which moments its bounds put before, on and behind it", (): void => {
  const { staging } = timeStaging({
    ...TRIAL_SETTING, id: "clock", end: atMoment("end"),
    bodies: [placeBody("body", createRowRig("body", []))],
    statements: [
      momentAt("begin", 0), momentAt("early", 1), momentAt("from", 2), momentAt("also", 2), momentAt("to", 4),
      // Nobody says whether it comes before the end of the way.
      { type: "instant", id: "loose", bounds: [{ after: atMoment("from"), least: 1, most: 9 }] },
      momentAt("end", 20),
      baseOf("moves", "body", spanOf(atMoment("from"), atMoment("to")), [], {
        root: { in: TRIAL_WORLD, keys: [{ at: atMoment("from"), place: TRIAL_ORIGIN }] },
      }),
    ],
  });
  const way: number = staging.statements.findIndex(({ statement }) => statement.type === "base");
  const { seconds } = clockWay(staging, way);
  const on = (id: string): number => seconds[staging.statements.find(({ statement }) => statement.id === id)!.from]!;
  assert.deepEqual(
    ["begin", "early", "from", "also", "to", "loose", "end"].map(on),
    [-1, -1, 0, 0, 1, 2, 2],
  );
});
