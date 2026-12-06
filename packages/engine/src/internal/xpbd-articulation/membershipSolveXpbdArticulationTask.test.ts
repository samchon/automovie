import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { membershipSolveXpbdArticulationTask } from "./membershipSolveXpbdArticulationTask";

describe("membershipSolveXpbdArticulationTask", () => {
  const body = (handle: number): AutoMovieEngineXpbdBody => ({ handle }) as unknown as AutoMovieEngineXpbdBody;
  const a = body(0);
  const b = body(1);
  const c = body(2);
  const tree = {
    states: [{ body: b }, { body: a }],
    places: [1, 0, undefined],
  } as unknown as AutoMovieEngineXpbdArticulation.ITree;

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
