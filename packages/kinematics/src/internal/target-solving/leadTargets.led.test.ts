import type { IAutoMovieDirections, IAutoMovieRig, IAutoMovieStagingStatement } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { TRIAL_SETTING } from "../test/trial/TRIAL_SETTING";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { createReachRig } from "../test/trial/createReachRig";
import { goalOnPlace } from "../test/trial/goalOnPlace";
import { meetAt } from "../test/trial/meetAt";
import { momentAt } from "../test/trial/momentAt";
import { onBody } from "../test/trial/onBody";
import { placeBody } from "../test/trial/placeBody";
import { playRounds } from "../test/trial/playRounds";
import { spanOf } from "../test/trial/spanOf";
import { wishFrame } from "../test/wishFrame";

const OPEN = { type: "open" } as const;
const FREE: IAutoMovieDirections = { turnX: OPEN, turnY: OPEN, turnZ: OPEN };

/** An arm that turns about Y and bends twice about X, with a jaw that slides along X beside its tip. */
const JAWED: IAutoMovieRig = ((arm: IAutoMovieRig): IAutoMovieRig => ({
  ...arm,
  links: [...arm.links, {
    id: "jaw", mass: null,
    solids: [{ kind: "box", id: "jawSolid", material: "steel", halfExtents: { x: 0.005, y: 0.03, z: 0.02 }, transform: { ...TRIAL_ORIGIN, position: { x: 0.005, y: -0.03, z: 0.03 } } }],
  }],
  joints: [...arm.joints!, {
    id: "jaw", parent: "h2Link", child: "jaw", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 0, z: 0.5 } },
    motion: { type: "axes", axes: [{ id: "along", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: 0, most: 0.1 }, rest: 0.1 }] },
  }],
}))(createReachRig("arm", ["y", "x", "x"], 0.5, 0));

/** The jaw closes on the block from the contact on, and stays on it. */
const closes = (closed: string): readonly IAutoMovieStagingStatement[] => [
  { type: "meeting", id: "solid", during: spanOf(atMoment("begin")), a: { bodies: ["arm"], only: [{ body: "arm", part: "jaw" }] }, b: { bodies: ["block"] }, law: { type: "solid", depth: 0, moves: "a" } },
  {
    type: "goal", id: "closes", when: spanOf(atMoment(closed)), by: [{ body: "arm", of: "jaw" }], roots: [], approach: { from: atMoment("contact") },
    aim: { type: "measure", measure: { type: "clearance", a: { bodies: ["arm"], only: [{ body: "arm", part: "jaw" }] }, b: { bodies: ["block"] } }, within: { most: 0 }, tolerance: 0.001 },
  },
];

test.each<readonly [string, readonly IAutoMovieStagingStatement[]]>([
  ["a thing without joints that hangs on a leading arm goes with it to the wish of the arm", []],
  ["a thing that hangs on an arm whose jaw closes on it goes with it to the wish of the arm", closes("closed")],
  ["a thing that is turned under an arm stays on it while the arm swings", [{
    ...wishFrame({ id: "turns", when: { type: "moment", at: atMoment("arrives") }, of: onBody("block"), hold: { turnY: 20 } }),
    approach: { from: atMoment("closed") },
  }]],
])("%s", (_name, more): void => {
  const { violations, detail } = playRounds({
    ...TRIAL_SETTING, id: "hangs", gravity: { x: 0, y: 0, z: 0 }, end: atMoment("end"),
    bodies: [
      placeBody("arm", JAWED, { values: [{ of: "h1", value: -40 }, { of: "h2", value: 80 }] }, true),
      placeBody("block", createBlockRig({
        id: "block", half: { x: 0.04, y: 0.04, z: 0.04 }, mass: 0.2, sites: [{ id: "top", frame: { ...TRIAL_ORIGIN, position: { x: 0, y: 0.04, z: 0 } } }],
      }), { place: { ...TRIAL_ORIGIN, position: { x: 0, y: -0.25, z: 1.266 } } }),
    ],
    statements: [
      momentAt("begin", 0), momentAt("contact", 0.6), momentAt("closed", 0.8), momentAt("arrives", 1.4), momentAt("end", 2),
      meetAt("holds", spanOf(atMoment("contact")), onBody("arm", "tip"), onBody("block", "top"), { hold: FREE, lead: 1, begin: { over: 0, approach: { from: atMoment("begin") } } }),
      { ...goalOnPlace("moves", atMoment("arrives"), onBody("arm", "tip"), { x: 0.15, y: 0.3, z: 0.95 }), approach: { from: atMoment("closed") } },
      ...more,
    ],
  });
  assert.deepEqual(violations, [], detail);
});
