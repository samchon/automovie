import type { IAutoMovieDirections } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createCartRig } from "../test/trial/createCartRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { placeGround } from "../test/trial/placeGround";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { relationShares } from "./relationShares";
import { wholeLeaders } from "./wholeLeaders";

const OPEN_TURNS: IAutoMovieDirections = {
  turnX: { type: "open" },
  turnY: { type: "open" },
  turnZ: { type: "open" },
};

const LEADER_RIG = createBlockRig({
  id: "leader",
  half: { x: 0.1, y: 0.1, z: 0.1 },
  mass: 1,
  sites: [],
});

describe("Whole-body leaders", (): void => {
  test("a 6-DOF frames relation on the root takes precedence over a rolling surface contact on a child wheel", (): void => {
    const staging = {
      ...TRIAL_SETTING,
      id: "follow-roll",
      end: atMoment("end"),
      bodies: [
        placeGround(),
        placeBody("leader", LEADER_RIG),
        placeBody("cart", createCartRig("cart", [{ id: "rear" }])),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 2),
        {
          type: "relation" as const,
          id: "follows",
          during: spanOf(atMoment("begin"), atMoment("end")),
          meet: "frames" as const,
          a: onBody("leader"),
          b: onBody("cart"),
        },
        {
          type: "relation" as const,
          id: "rolls",
          during: spanOf(atMoment("begin"), atMoment("end")),
          meet: "surfaces" as const,
          a: onBody("ground", "floor"),
          b: onBody("cart", "rearTread"),
          hold: OPEN_TURNS,
        },
        {
          type: "path" as const,
          id: "leads",
          during: spanOf(atMoment("begin"), atMoment("end")),
          pace: { type: "eased" as const },
          course: {
            type: "points" as const,
            frame: onBody("leader"),
            in: { type: "world" as const },
            points: [{ place: { x: 0, y: 0, z: 0 } }, { place: { x: 0, y: 0, z: 1 } }],
            attitude: { type: "free" as const },
          },
        },
      ],
    };
    withTimed(staging, ({ staging: resolved, schedule }) => {
      const rows = relationShares(resolved, schedule, 0);
      const leaders = wholeLeaders(resolved, rows);
      const follows: number = resolved.statements.findIndex(
        (one) => one.address.path[0] === "follows",
      );
      assert.equal(leaders[2], follows);
    });
  });

  test("an open-yaw hitch relation does not override a rolling surface contact", (): void => {
    const staging = {
      ...TRIAL_SETTING,
      id: "tow-roll",
      end: atMoment("end"),
      bodies: [
        placeGround(),
        placeBody("tractor", LEADER_RIG),
        placeBody("cart", createCartRig("cart", [{ id: "rear" }])),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 2),
        {
          type: "relation" as const,
          id: "tows",
          during: spanOf(atMoment("begin"), atMoment("end")),
          meet: "frames" as const,
          a: onBody("tractor"),
          b: onBody("cart"),
          lead: 1,
          hold: { turnY: { type: "open" as const } },
        },
        {
          type: "relation" as const,
          id: "rolls",
          during: spanOf(atMoment("begin"), atMoment("end")),
          meet: "surfaces" as const,
          a: onBody("ground", "floor"),
          b: onBody("cart", "rearTread"),
          lead: 1,
          hold: OPEN_TURNS,
        },
      ],
    };
    withTimed(staging, ({ staging: resolved, schedule }) => {
      const rows = relationShares(resolved, schedule, 0);
      const leaders = wholeLeaders(resolved, rows);
      assert.equal(leaders[2], -1);
    });
  });
});
