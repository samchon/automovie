import assert from "node:assert/strict";
import { describe, it } from "vitest";

import type { IHumanAction } from "./IHumanAction";
import { unplayedField } from "./unplayedField";

const sole = { type: "foot", side: "left" } as const;
const upright = { trunk: { pitch: 0 } };

describe("unplayedField", () => {
  it("names a declared field without a law by its path", () => {
    const parts: readonly (readonly [IHumanAction.Part, readonly (string | number)[]])[] = [
      [{ type: "lieDown", props: { start: "a", route: [
        { posture: "kneel", time: "b" }, { posture: "sitSide", time: "c", legs: "right" }] } }, ["route", 1, "legs"]],
      [{ type: "support", props: { contacts: [
        { effector: sole }, { effector: sole, travel: { type: "roll" } }] } }, ["contacts", 1, "travel"]],
      [{ type: "support", props: { contacts: [{ effector: sole }], keys: [
        { time: "a", posture: upright, balance: "free" }] } }, ["keys", 0, "balance"]],
      [{ type: "trunkTurn", props: { start: "a", end: "b", by: { type: "yaw", degrees: 40 }, feet: "pivot" } }, ["feet"]],
    ];
    for (const [part, path] of parts) assert.deepEqual(unplayedField(part), path);
  });

  it("passes the same parts without the field or with its present meaning", () => {
    const parts: readonly IHumanAction.Part[] = [
      { type: "lieDown", props: { start: "a", route: [{ posture: "sitSide", time: "c", legs: "left" }] } },
      { type: "support", props: { contacts: [{ effector: sole }], keys: [{ time: "a", posture: upright }] } },
      { type: "trunkTurn", props: { start: "a", end: "b", by: { type: "yaw", degrees: 40 }, feet: "planted" } },
    ];
    for (const part of parts) assert.equal(unplayedField(part), undefined);
  });
});
