import type { IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { nextReadOf } from "./nextReadOf";

/** The next reading of the arm behind the call at 1 s, where a contact until 2 s is called off then or not. */
const nextOf = (called: boolean, ...others: readonly IAutoMovieStagingStatement[]): number => {
  const contact = (up: string): IAutoMovieStagingStatement =>
    meetAt("touch", spanOf(atMoment(`${up}begin`), atMoment(`${up}leave`)), onBody("ground", "floor"), onBody("arm", "tip"));
  return withTimed({
    ...TRIAL_SETTING, id: "called", end: atMoment("end"),
    bodies: [placeGround(), placeBody("arm", createReachRig("arm", ["x"], 1, 0), {}, true)],
    statements: [
      momentAt("begin", 0), momentAt("call", 1), momentAt("leave", 2), momentAt("later", 3), momentAt("end", 4),
      ...(called ? [{ type: "group", id: "act", until: atMoment("call"), statements: [contact("../")] } as const] : [contact("")]),
      ...others,
    ],
  }, (timed) => nextReadOf(timed, timed.staging.bodies.findIndex(({ id }) => id === "arm"), 1, 4));
};

test("a contact that is called off reads its body no more, one that goes on reads it at its end", (): void => {
  const goal: IAutoMovieStagingStatement = goalOnValue({ id: "up", at: atMoment("later"), body: "arm", of: "h0", axis: "turn", value: 0, spread: 0 });
  assert.equal(nextOf(false), 2);
  assert.equal(nextOf(true), 4);
  assert.equal(nextOf(false, goal), 2);
  assert.equal(nextOf(true, goal), 3);
});
