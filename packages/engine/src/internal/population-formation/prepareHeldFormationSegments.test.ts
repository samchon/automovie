import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IHeldFormationSegment } from "./IHeldFormationSegment";
import { prepareHeldFormationSegments } from "./prepareHeldFormationSegments";

function segment(name: string, start: number, end: number): IHeldFormationSegment<string> {
  return { start, end, retained: `${name} done`, read: (t: number): string => `${name}@${t}` };
}

describe("prepareHeldFormationSegments", () => {
  test("reads identity before the first cue and nothing without cues", () => {
    assert.equal(prepareHeldFormationSegments([], "rest")(4), "rest");
    assert.equal(prepareHeldFormationSegments([segment("a", 1, 3)], "rest")(0.5), "rest");
  });

  test("reads a running cue and holds its end state until the next starts", () => {
    const read = prepareHeldFormationSegments([segment("a", 1, 3), segment("b", 5, 7)], "rest");
    assert.equal(read(1), "a@1");
    assert.equal(read(2), "a@2");
    assert.equal(read(3), "a done");
    assert.equal(read(4), "a done");
    assert.equal(read(6), "b@6");
    assert.equal(read(7), "b done");
    assert.equal(read(100), "b done");
  });

  test("lets a later cue pass only after every earlier cue has passed", () => {
    // b starts and ends inside a; a still owns the state until it ends at 10.
    const read = prepareHeldFormationSegments([segment("a", 1, 10), segment("b", 2, 3)], "rest");
    assert.equal(read(4), "a@4");
    assert.equal(read(10), "b done");
  });

  test("reads the last cue's end state at NaN", () => {
    const read = prepareHeldFormationSegments([segment("a", 1, 3), segment("b", 5, 7)], "rest");
    assert.equal(read(Number.NaN), "b done");
  });
});
