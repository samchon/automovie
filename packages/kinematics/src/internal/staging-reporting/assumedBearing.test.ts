import assert from "node:assert/strict";
import { test } from "vitest";

import { FOUR_LEGGED_RIG } from "../test/FOUR_LEGGED_RIG";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { assumedBearing } from "./assumedBearing";
import { prepareStatementsAt } from "./prepareStatementsAt";

test("an earlier foothold stays assumed until another relation states it", () => {
  const begin = atMoment("begin");
  const timed = timeStaging({
    ...TRIAL_SETTING,
    id: "footholds",
    end: atMoment("end"),
    bodies: [placeBody("a", FOUR_LEGGED_RIG)],
    statements: [
      momentAt("begin", 0), momentAt("middle", 1), momentAt("stand-at", 1.5), momentAt("end", 2),
      {
        type: "relation", id: "remember", meet: "frames", a: { type: "world" }, b: onBody("a", "fore-left-hoof"),
        during: spanOf(begin), hold: { x: { type: "kept", at: begin } },
      },
      {
        type: "relation", id: "choose", meet: "frames", a: { type: "world" }, b: onBody("a", "fore-right-hoof"),
        during: spanOf(begin), hold: { x: { type: "rested" } },
      },
      {
        type: "relation", id: "stand", meet: "frames", a: { type: "world" }, b: onBody("a", "fore-left-hoof"),
        during: spanOf(atMoment("stand-at")), hold: { x: { type: "held", value: 0.2 } },
      },
      ...["begin", "middle", "end"].map((id) =>
        goalOnPlace(`at-${id}`, atMoment(id), onBody("a"), { x: 0, y: 0, z: 0 })),
    ],
  });
  const active = prepareStatementsAt(timed);
  const at = (id: string, second: number) => {
    const interval = { start: second, end: second };
    const number = timed.staging.statements.findIndex((one) => one.statement.id === `at-${id}`);
    return assumedBearing(timed, number, timed.reads, { whole: interval, interval, side: "right" }, active)[0]!.ends;
  };
  assert.deepEqual(at("begin", 0), ["hind-left", "hind-right"]);
  assert.deepEqual(at("middle", 1), ["fore-left", "hind-left", "hind-right"]);
  assert.deepEqual(at("end", 2), ["hind-left", "hind-right"]);
});
