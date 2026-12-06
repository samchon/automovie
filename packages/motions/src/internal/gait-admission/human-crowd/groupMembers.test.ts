import type { IAutoMovieMotionHumanEnsemble } from "@automovie/interface";

import { assert, describe, it } from "../../../../../../tooling/test-runner/src/support/unit";

import { groupMembers } from "./groupMembers";

describe("groupMembers", () => {
  const members: readonly IAutoMovieMotionHumanEnsemble.IMember[] = [0, 1, 2, 3, 4].map(member);

  it("indexes each group in authored order without assigning an omitted member", () => {
    const indexed = groupMembers(members, [
      { index: 0, members: [1, 0] },
      { index: 1, members: [3, 4] },
    ]);

    assert.deepEqual(indexed.get(0)?.map(({ subject }) => subject), ["cast.1", "cast.0"]);
    assert.equal(indexed.get(0), indexed.get(1));
    assert.equal(indexed.has(2), false);
    assert.deepEqual(indexed.get(3)?.map(({ subject }) => subject), ["cast.3", "cast.4"]);
    assert.equal(indexed.get(3), indexed.get(4));
  });

  it("refuses duplicate assignments and unknown indices on the declaring group", () => {
    assert.throws(() => groupMembers(members, [{ index: 0, members: [0, 5] }]), {
      kind: "parameter", axis: "groups[0].members", value: 5,
    });
    assert.throws(() => groupMembers(members, [
      { index: 0, members: [0, 1] },
      { index: 1, members: [1, 2] },
    ]), { kind: "parameter", axis: "groups[1].members", value: 1 });
  });

  it("reports the minimum size of an authored walking group", () => {
    assert.throws(() => groupMembers(members, [{ index: 0, members: [2] }]), {
      kind: "parameter",
      axis: "groups[0].members",
      feasible: { kind: "range", minimum: 2, maximum: 5, unit: "members" },
    });
  });
});

function member(index: number): IAutoMovieMotionHumanEnsemble.IMember {
  const subject = `cast.${index}`;
  return {
    index,
    subject,
    role: null,
    get body(): never {
      throw new Error("Membership lookup does not need prepared anatomy");
    },
    pool: 0,
    attributes: {},
    proficiency: { type: "level", level: "trained" },
    place: { at: { x: 0, y: 0, z: 0 }, yaw: 0 },
    slot: null,
    detail: "full",
    prop(name: string): string {
      return `${subject}.${name}`;
    },
  };
}
