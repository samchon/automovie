import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnValue } from "../test/trial/goalOnValue";
import { momentAt } from "../test/trial/momentAt";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { timeStaging } from "../test/trial/timeStaging";

test.each([
  { asked: ["leader"], moved: ["follower"], what: "only the follower moves for a table whose leader alone has a goal" },
  { asked: ["follower"], moved: ["leader", "follower"], what: "a leader without a goal moves with a follower that has one" },
  { asked: ["leader", "follower"], moved: ["leader", "follower"], what: "both sides of a table move where both have a goal" },
  { asked: [], moved: ["leader", "follower"], what: "both sides of a table move where none has a goal" },
])("$what", ({ asked, moved }): void => {
  const { staging, reads } = timeStaging({
    ...TRIAL_SETTING, id: "tied", end: atMoment("end"),
    bodies: ["leader", "follower"].map((id) => placeBody(id, createReachRig(id, ["x"], 0.3, 0), {}, true)),
    statements: [
      momentAt("begin", 0), momentAt("end", 1),
      {
        type: "coupling", id: "table", during: spanOf(atMoment("begin"), atMoment("end")),
        tie: {
          type: "table",
          leader: { type: "coordinate", coordinate: { body: "leader", of: "h0" } },
          follower: { type: "coordinate", coordinate: { body: "follower", of: "h0" } },
          rows: [{ leader: 0, follower: 0 }, { leader: 90, follower: 45 }],
        },
      },
      ...asked.map((body) => goalOnValue({ id: `asks ${body}`, at: atMoment("end"), body, of: "h0", axis: "turn", value: 20, spread: 0 })),
    ],
  });
  const { may, unknowns } = reads.statements[staging.statements.findIndex(({ statement }) => statement.id === "table")]!;
  assert.deepEqual(may.map(({ body }) => staging.bodies[body]!.id), moved);
  assert.deepEqual(unknowns.map(({ body }) => staging.bodies[body]!.id), ["leader", "follower"]);
});
