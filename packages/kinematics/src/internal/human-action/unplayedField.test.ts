import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IHumanAction } from "./IHumanAction";
import { unplayedField } from "./unplayedField";

const sole = { type: "foot", side: "left" } as const;
const upright = { trunk: { pitch: 0 } };

describe("unplayedField", () => {
  it("names a declared field without a law by its path", () => {
    const parts: readonly (readonly [IHumanAction.Part, readonly (string | number)[]])[] = [
      [{ type: "support", props: { contacts: [
        { effector: sole }, { effector: sole, travel: { type: "roll" } }] } }, ["contacts", 1, "travel"]],
      [{ type: "support", props: { contacts: [{ effector: sole }], keys: [
        { time: "a", posture: upright, balance: "free" }] } }, ["keys", 0, "balance"]],
      [{ type: "trunkTurn", props: { start: "a", end: "b", by: { type: "yaw", degrees: 40 }, feet: "pivot" } }, ["feet"]],
      [{ type: "handClose", props: { side: "left", start: "a", fingers: { type: "hooked", digits: ["little"] },
        target: { type: "site", entity: "b", site: "palmRight" } } }, ["fingers"]],
      [{ type: "travel", props: { start: "a", end: "b", target: { type: "root" },
        between: { first: { type: "site", entity: "wall", site: "a" }, second: { type: "site", entity: "wall", site: "b" } } } },
      ["between"]],
    ];
    for (const [part, path] of parts) assert.deepEqual(unplayedField(part), path);
  });

  it("passes the same parts without the field or with its present meaning", () => {
    const parts: readonly IHumanAction.Part[] = [
      { type: "lieDown", props: { start: "a", route: [{ posture: "kneel", time: "b", lead: "left" },
        { posture: "sitSide", time: "c", legs: "right", touches: ["palmRight", "hipRight"] }] } },
      { type: "support", props: { contacts: [{ effector: sole }], keys: [{ time: "a", posture: upright }] } },
      { type: "trunkTurn", props: { start: "a", end: "b", by: { type: "yaw", degrees: 40 }, feet: "planted" } },
      { type: "handClose", props: { side: "left", start: "a", target: { type: "site", entity: "b", site: "palmRight" } } },
      { type: "meetingLink", props: { start: "a", end: "d", role: "lead", partner: "b", holds: [{ kind: "grip",
        effector: { type: "hand", side: "left" }, on: { type: "site", site: "palmRight" }, start: "b", end: "c",
        at: { type: "site", site: "sternum" }, freedom: { type: "fixed" } }] } },
      { type: "travel", props: { start: "a", end: "b", target: { type: "root" },
        gait: { arms: { shoulder: 10, elbow: 20, swing: 0, flexion: 30, abduction: 15 } } } },
    ];
    for (const part of parts) assert.equal(unplayedField(part), undefined);
  });
});
