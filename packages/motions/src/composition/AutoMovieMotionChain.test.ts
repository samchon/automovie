import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieChain,
  IAutoMovieComposition,
  IAutoMovieIntent,
} from "@automovie/interface";

import { AutoMovieMotionChain } from "./AutoMovieMotionChain";

describe("AutoMovieMotionChain", (): void => {
  function act(capability: string): IAutoMovieIntent {
    return { subject: "a", capability };
  }
  function intent(capability: string): IAutoMovieComposition {
    return { type: "intent", intent: act(capability) };
  }

  /** A production chain with a verb of its own. */
  class Performer extends AutoMovieMotionChain {
    public turn(): Performer {
      return this.next(act("turn"));
    }
  }

  /**
   * `AutoMovieMotionChain` immutably appends with `next` or `with`, flattening
   * only groups of the same kind and returning a chain of the caller's class.
   */
  test("next flattens a sequence head and leaves the first chain alone", (): void => {
    const first: IAutoMovieChain = AutoMovieMotionChain.of(act("reach"));
    const sequence: IAutoMovieChain = first.next(act("turn")).next(act("nod"));
    assert.deepEqual(
      [first.node, sequence.node],
      [intent("reach"), { type: "sequence", parts: [intent("reach"), intent("turn"), intent("nod")] }],
    );
  });

  test("next after with nests the parallel group", (): void => {
    assert.deepEqual(AutoMovieMotionChain.of(act("reach")).with(act("watch")).with(act("wait")).next(act("turn")).node, {
      type: "sequence",
      parts: [{ type: "parallel", parts: [intent("reach"), intent("watch"), intent("wait")] }, intent("turn")],
    });
  });

  test("a subclass keeps its own verb after every step", (): void => {
    const first: IAutoMovieChain = AutoMovieMotionChain.of(act("reach"));
    const own: Performer = new Performer(first.node).with(act("watch")).turn();
    assert.deepEqual(own.turn().node, {
      type: "sequence",
      parts: [{ type: "parallel", parts: [intent("reach"), intent("watch")] }, intent("turn"), intent("turn")],
    });
  });
});
