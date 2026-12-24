import type { IAutoMovieMotionHumanMeeting as Meeting } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { Rigs } from "../performance/retainedRigs";
import { drivenLimbs } from "./drivenLimbs";

const RIGS: Rigs = new Map([["b", {
  parents: new Map(),
  sites: new Map(([["palmLeft", "leftHand"], ["sternum", "chest"]] as const).map(([name, bone]) =>
    [name, { bone, frame: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }])),
}]]);

function link(hold: Pick<Meeting.ILinkHold<string>, "on" | "at">): IHumanAction {
  return {
    parts: [{ type: "meetingLink", props: { role: "lead", partner: "b", start: "meet", end: "part",
      holds: [{ kind: "grip", effector: { type: "hand", side: "right" }, ...hold }] } }],
    row: {
      performer: "a", action: "lead", program: "lead", occurrence: { root: "lead", path: [], iterations: [] },
      role: null, overlay: null, entry: 0, interval: { start: 0, end: 3 }, entryBase: "standing", exitBase: "standing",
      defaults: [], variations: [], requested: undefined, decisive: null, events: [],
      instants: ["start", "meet", "part", "end"].map((name, filmSecond) => ({ name, filmSecond })),
    },
  };
}

describe("drivenLimbs", () => {
  const at = { type: "world", transform: { position: { x: 0, y: 1, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } } as const;

  it("counts the partner's arm that a touch takes to a declared place", () => {
    const driven = drivenLimbs([link({ on: { type: "site", site: "palmLeft" }, at })], RIGS);
    assert.deepEqual(driven.get("a")?.get("rightHand"), [{ start: 1, end: 2 }]);
    assert.deepEqual(driven.get("b")?.get("leftHand"), [{ start: 1, end: 2 }]);
    assert.equal(driven.get("b")?.has("rightHand"), false);
  });

  it("leaves a partner alone whose hand is only touched or whose trunk is taken", () => {
    for (const hold of [{ on: { type: "site", site: "palmLeft" } }, { on: { type: "site", site: "sternum" }, at }] as const)
      assert.equal(drivenLimbs([link(hold)], RIGS).has("b"), false);
  });
});
