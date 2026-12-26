import type { IAutoMovieRig, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { rootSections } from "../root-carrying/rootSections";
import { relationShares } from "../solve-order/relationShares";
import { wholeLeaders } from "../solve-order/wholeLeaders";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createReachRig } from "../test/trial/createReachRig";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { readHolders } from "./readHolders";

const SLIDING_BOW: IAutoMovieRig = {
  type: "rig",
  id: "bow",
  links: [
    { id: "rail", mass: null, solids: [] },
    {
      id: "string",
      mass: {
        mass: 0.05,
        centre: { x: 0, y: 0, z: 0 },
        moments: { x: 1e-4, y: 1e-4, z: 1e-4 },
        products: { x: 0, y: 0, z: 0 },
      },
      solids: [],
    },
  ],
  joints: [
    {
      id: "drawn",
      parent: "rail",
      child: "string",
      frame: TRIAL_ORIGIN,
      motion: {
        type: "axes",
        axes: [
          {
            id: "along",
            motion: "slide",
            direction: { x: 0, y: 0, z: 1 },
            range: { least: -0.5, most: 0.4 },
            rest: 0,
          },
        ],
      },
    },
  ],
  sites: [
    {
      id: "nock",
      surface: { type: "point" },
      on: { type: "link", id: "string", frame: TRIAL_ORIGIN },
    },
  ],
};

describe("Fixed bodies are never carried as held payloads", (): void => {
  test("explicit lead: 1 on a fixed articulated body keeps relation share for joints without assigning a root holder", (): void => {
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "fixed-bow-lead",
      end: atMoment("end"),
      bodies: [
        placeBody("arm", createReachRig("arm", ["y", "x"], 0.4, 0), {}, true),
        placeBody("bow", SLIDING_BOW, { place: { position: { x: 0, y: 0, z: 0.7 }, rotation: TRIAL_ORIGIN.rotation } }, true),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        {
          type: "relation",
          id: "draws",
          during: spanOf(atMoment("begin"), atMoment("end")),
          meet: "frames",
          a: onBody("arm", "tip"),
          b: onBody("bow", "nock"),
          hold: { turnX: { type: "open" }, turnY: { type: "open" }, turnZ: { type: "open" } },
          lead: 1,
        },
      ],
    };
    withTimed(staging, (timed) => {
      const rows = relationShares(timed.staging, timed.schedule, 0);
      assert.equal(rows.length, 1);
      assert.equal(rows[0]!.share, 1, "explicit lead: 1 still directs joint solve order toward bow");
      assert.equal(wholeLeaders(timed.staging, rows)[1], -1, "fixed body never gets a whole-body leader");
      const held = readHolders(timed.staging, timed.schedule).find(({ body }) => body === 1);
      assert.ok(held !== undefined);
      assert.equal(held.holder, -1, "fixed body root stays in world frame");
      assert.deepEqual([...held.relations], [rows[0]!.relation], "relation remains recorded as a giver");
      const sections = rootSections(timed, true).filter(({ body }) => body === 1);
      assert.equal(sections.length, 1);
      assert.equal(sections[0]!.holder, -1);
      assert.equal(sections[0]!.by, "rest");
    });
  });

  test("explicit lead: 1 to a world frame does not move a fixed body root", (): void => {
    const staging: IAutoMovieStaging = {
      ...TRIAL_SETTING,
      id: "fixed-world-relation",
      end: atMoment("end"),
      bodies: [
        placeBody("bow", SLIDING_BOW, { place: { position: { x: 0, y: 0, z: 0.7 }, rotation: TRIAL_ORIGIN.rotation } }, true),
      ],
      statements: [
        momentAt("begin", 0),
        momentAt("end", 1),
        {
          type: "relation",
          id: "pinned",
          during: spanOf(atMoment("begin"), atMoment("end")),
          meet: "frames",
          a: { type: "world" },
          b: onBody("bow"),
          hold: {},
          lead: 1,
        },
      ],
    };
    withTimed(staging, (timed) => {
      const sections = rootSections(timed, true).filter(({ body }) => body === 0);
      assert.equal(sections.length, 1);
      assert.equal(sections[0]!.holder, -1);
      assert.equal(sections[0]!.by, "rest", "fixed body root rests instead of following a world relation");
    });
  });
});
