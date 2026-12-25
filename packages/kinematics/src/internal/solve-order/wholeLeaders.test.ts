import type { IAutoMovieDirections } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createCartRig } from "../test/trial/createCartRig";
import { createReachRig } from "../test/trial/createReachRig";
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

  test("a 6-DOF hand hold stays leader across an overlap with an open-yaw fixed table contact until release", (): void => {
    const staging = {
      ...TRIAL_SETTING,
      id: "hand-to-open-yaw-table",
      end: atMoment("end"),
      bodies: [
        placeGround(),
        placeBody("table", LEADER_RIG, {}, true),
        placeBody("bearer", createReachRig("bearer", ["y", "x"], 0.4, 0)),
        placeBody("glass", LEADER_RIG),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("down", 1),
        momentAt("end", 2),
        {
          type: "relation" as const,
          id: "stands",
          during: spanOf(atMoment("begin"), atMoment("end")),
          meet: "frames" as const,
          a: onBody("ground", "floor"),
          b: onBody("bearer"),
        },
        {
          type: "relation" as const,
          id: "leftHolds",
          during: spanOf(atMoment("begin"), atMoment("down")),
          meet: "frames" as const,
          a: onBody("glass"),
          b: onBody("bearer", "tip"),
          hold: {
            turnX: { type: "kept" as const, at: atMoment("begin") },
            turnY: { type: "kept" as const, at: atMoment("begin") },
            turnZ: { type: "kept" as const, at: atMoment("begin") },
          },
        },
        {
          type: "relation" as const,
          id: "tableB",
          during: spanOf(atMoment("down", -0.05), atMoment("end")),
          meet: "frames" as const,
          a: onBody("table"),
          b: onBody("glass"),
          hold: { turnY: { type: "open" as const } },
        },
      ],
    };
    withTimed(staging, ({ staging: resolved, schedule }) => {
      const leftHolds: number = resolved.statements.findIndex(
        (one) => one.address.path[0] === "leftHolds",
      );
      const tableB: number = resolved.statements.findIndex(
        (one) => one.address.path[0] === "tableB",
      );
      assert.equal(schedule.phases.length, 3);
      assert.equal(wholeLeaders(resolved, relationShares(resolved, schedule, 0))[3], leftHolds);
      assert.equal(wholeLeaders(resolved, relationShares(resolved, schedule, 1))[3], leftHolds);
      assert.equal(wholeLeaders(resolved, relationShares(resolved, schedule, 2))[3], tableB);
    });
  });

  test("a 6-DOF fixed table hold still takes precedence over a 6-DOF hand hold during overlap", (): void => {
    const staging = {
      ...TRIAL_SETTING,
      id: "full-table-to-hand",
      end: atMoment("end"),
      bodies: [
        placeGround(),
        placeBody("table", LEADER_RIG, {}, true),
        placeBody("bearer", createReachRig("bearer", ["y", "x"], 0.4, 0)),
        placeBody("glass", LEADER_RIG),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("grasp", 1),
        momentAt("end", 2),
        {
          type: "relation" as const,
          id: "stands",
          during: spanOf(atMoment("begin"), atMoment("end")),
          meet: "frames" as const,
          a: onBody("ground", "floor"),
          b: onBody("bearer"),
        },
        {
          type: "relation" as const,
          id: "tableA",
          during: spanOf(atMoment("begin"), atMoment("grasp", 0.05)),
          meet: "frames" as const,
          a: onBody("table"),
          b: onBody("glass"),
        },
        {
          type: "relation" as const,
          id: "rightHolds",
          during: spanOf(atMoment("grasp"), atMoment("end")),
          meet: "frames" as const,
          a: onBody("glass"),
          b: onBody("bearer", "tip"),
          hold: {
            turnX: { type: "kept" as const, at: atMoment("grasp") },
            turnY: { type: "kept" as const, at: atMoment("grasp") },
            turnZ: { type: "kept" as const, at: atMoment("grasp") },
          },
        },
      ],
    };
    withTimed(staging, ({ staging: resolved, schedule }) => {
      const tableA: number = resolved.statements.findIndex(
        (one) => one.address.path[0] === "tableA",
      );
      const rightHolds: number = resolved.statements.findIndex(
        (one) => one.address.path[0] === "rightHolds",
      );
      assert.equal(schedule.phases.length, 3);
      assert.equal(wholeLeaders(resolved, relationShares(resolved, schedule, 0))[3], tableA);
      assert.equal(wholeLeaders(resolved, relationShares(resolved, schedule, 1))[3], tableA);
      assert.equal(wholeLeaders(resolved, relationShares(resolved, schedule, 2))[3], rightHolds);
    });
  });

  test("an explicit stated lead on a partial fixed contact is never overridden by an unstated 6-DOF hold", (): void => {
    const staging = {
      ...TRIAL_SETTING,
      id: "explicit-lead-open-yaw",
      end: atMoment("end"),
      bodies: [
        placeGround(),
        placeBody("table", LEADER_RIG, {}, true),
        placeBody("bearer", createReachRig("bearer", ["y", "x"], 0.4, 0)),
        placeBody("glass", LEADER_RIG),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        {
          type: "relation" as const,
          id: "stands",
          during: spanOf(atMoment("begin"), atMoment("end")),
          meet: "frames" as const,
          a: onBody("ground", "floor"),
          b: onBody("bearer"),
        },
        {
          type: "relation" as const,
          id: "leftHolds",
          during: spanOf(atMoment("begin"), atMoment("end")),
          meet: "frames" as const,
          a: onBody("glass"),
          b: onBody("bearer", "tip"),
        },
        {
          type: "relation" as const,
          id: "tableB",
          during: spanOf(atMoment("begin"), atMoment("end")),
          meet: "frames" as const,
          a: onBody("table"),
          b: onBody("glass"),
          hold: { turnY: { type: "open" as const } },
          lead: 1,
        },
      ],
    };
    withTimed(staging, ({ staging: resolved, schedule }) => {
      const tableB: number = resolved.statements.findIndex(
        (one) => one.address.path[0] === "tableB",
      );
      assert.equal(wholeLeaders(resolved, relationShares(resolved, schedule, 0))[3], tableB);
    });
  });
});
