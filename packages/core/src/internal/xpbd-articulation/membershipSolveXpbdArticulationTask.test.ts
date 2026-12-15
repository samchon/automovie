import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";
import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { membershipSolveXpbdArticulationTask } from "./membershipSolveXpbdArticulationTask";

describe("membershipSolveXpbdArticulationTask", () => {
  const body = (handle: number): AutoMovieCoreXpbdBody => ({ handle }) as unknown as AutoMovieCoreXpbdBody;
  const a = body(0);
  const b = body(1);
  const c = body(2);
  const tree = {
    states: [{ body: b }, { body: a }],
    places: [1, 0, undefined],
  } as unknown as AutoMovieCoreXpbdArticulation.ITree;

  test("marks the tree states of the given bodies", () => {
    const states = membershipSolveXpbdArticulationTask(tree, [a]);
    assert.equal(states[1], true);
    assert.equal(states[0], undefined);
  });

  test("skips a body outside the tree or one whose handle names another state's body", () => {
    const stranger = body(1);
    assert.deepEqual(membershipSolveXpbdArticulationTask(tree, [c, stranger]), []);
  });
});
