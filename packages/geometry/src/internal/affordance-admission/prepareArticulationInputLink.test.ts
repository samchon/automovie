import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieAffordance, IAutoMovieAffordanceJoint } from "@automovie/interface";

import { prepareArticulationInputLink } from "./prepareArticulationInputLink";

const affordance = (value: object): IAutoMovieAffordanceJoint => value as IAutoMovieAffordanceJoint;

const door = affordance({ id: "door", kind: "hinge", travel: 90, reverse: 10 });
const handle = affordance({
  id: "handle",
  kind: "hinge",
  travel: 180,
  follows: { id: "door", type: "ratio", ratio: 2, reversible: true },
});
const byId = new Map<string, IAutoMovieAffordance>([
  ["door", door],
  ["handle", handle],
]);

describe("prepareArticulationInputLink", (): void => {
  test("a free joint carries its own range and no leader", (): void => {
    assert.deepEqual(prepareArticulationInputLink(door, byId), {
      id: "door",
      range: { minimum: -10, maximum: 90 },
      leader: undefined,
      inverse: undefined,
    });
  });

  test("a reversible follower inverts its travel to the leader's", (): void => {
    const link = prepareArticulationInputLink(handle, byId);
    assert.equal(link.leader, "door");
    assert.deepEqual(link.range, { minimum: 0, maximum: 180 });
    assert.equal(link.inverse!(90), 45);
  });

  test("a one-way or dangling follower has no inverse", (): void => {
    const oneWay = affordance({ ...handle, follows: { id: "door", type: "ratio", ratio: 2 } });
    assert.equal(prepareArticulationInputLink(oneWay, byId).inverse, undefined);
    const dangling = affordance({ ...handle, follows: { id: "gone", type: "ratio", ratio: 2, reversible: true } });
    const link = prepareArticulationInputLink(dangling, byId);
    assert.equal(link.leader, "gone");
    assert.equal(link.inverse, undefined);
  });
});
