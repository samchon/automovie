import type { IAutoMoviePhysicalOwnershipEvent } from "@automovie/interface";

import { assert, describe, it } from "../../../../../test/src/support/unit";
import { prepareCompletedPhysicalOwnership } from "./prepareCompletedPhysicalOwnership";
import { prepareSamplePhysicalOwnership } from "./prepareSamplePhysicalOwnership";

describe("physical ownership readers", () => {
  it("uses the last-listed transition for ties and overlapping producer rows", () => {
    const events = [
      transition(0, "authored"),
      transition(0.5, "return"),
      transition(0.5, "dynamic"),
      transition(0.9, "authored"),
      transition(0.7, "return"),
      { ...transition(0, "dynamic"), bone: "child" },
    ];
    for (const prepare of [prepareSamplePhysicalOwnership, prepareCompletedPhysicalOwnership]) {
      const read = prepare(events, 1);
      const root = read("actor", "root");
      assert.deepEqual([1, 0.49, 0.5, 0.699, 0.7].map(root), [
        "return", "authored", "dynamic", "dynamic", "return",
      ]);
      assert.equal(read("actor", "child")(1), "dynamic");
    }
  });

  it("reads new live transitions without changing an already completed snapshot", () => {
    const events = [transition(0, "authored")];
    const live = prepareSamplePhysicalOwnership(events, 1)("actor", "root");
    const completed = prepareCompletedPhysicalOwnership(events, 1)("actor", "root");
    events.push(transition(0.5, "dynamic"));

    assert.equal(live(0.75), "dynamic");
    assert.equal(completed(0.75), "authored");
    assert.equal(prepareCompletedPhysicalOwnership(events, 1)("actor", "root")(0.75), "dynamic");
  });

  it("refuses samples outside the film and missing prior authority at admitted times", () => {
    const events = [transition(0.5, "dynamic")];
    for (const prepare of [prepareSamplePhysicalOwnership, prepareCompletedPhysicalOwnership]) {
      const read = prepare(events, 1);
      const root = read("actor", "root");
      for (const t of [-0.01, 1.01, NaN])
        assert.throws(() => root(t), /Physics ownership read outside completed film/);
      assert.throws(() => root(0.49), /Physics ownership segment missing: actor\/root/);
      assert.throws(
        () => read("actor", "child")(0.5),
        /Physics ownership segment missing: actor\/child/,
      );
      assert.equal(root(0.5), "dynamic");
    }
  });
});

function transition(
  time: number,
  kind: IAutoMoviePhysicalOwnershipEvent["kind"],
): IAutoMoviePhysicalOwnershipEvent {
  return { body: "actor", bone: "root", time, kind };
}
