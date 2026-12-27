import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";
import { joinBodies } from "./joinBodies";

test("bodies hang together over a chain of holds at any seconds, and not through what stands fixed", (): void => {
  const names: readonly string[] = ["alone", "wall", "first", "second", "third", "beside"];
  const hold = (one: string, other: string, from: string, to: string) =>
    meetAt(`${one}-${other}`, spanOf(atMoment(from), atMoment(to)), onBody(one, "tip"), onBody(other, "tip"));
  const { staging } = timeStaging({
    ...TRIAL_SETTING, id: "chain", end: atMoment("end"),
    bodies: names.map((id) => placeBody(id, createReachRig(id, ["y"], 1, 0), {}, id === "wall")),
    statements: [
      momentAt("start", 0), momentAt("half", 1), momentAt("end", 2),
      hold("third", "second", "half", "end"), hold("wall", "first", "start", "end"), hold("wall", "beside", "start", "end"),
      hold("first", "second", "start", "half"),
    ],
  });
  const joined = joinBodies(staging).map((bodies) => [...bodies].sort((a, b) => a - b).map((body) => names[body]));
  assert.deepEqual(joined, [
    ["alone"], ["wall"], ["first", "second", "third"], ["first", "second", "third"], ["first", "second", "third"], ["beside"],
  ]);
});
