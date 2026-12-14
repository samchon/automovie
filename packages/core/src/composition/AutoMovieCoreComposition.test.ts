import assert from "node:assert/strict";
import type { IAutoMovieChain, IAutoMovieComposition, IAutoMovieIntent } from "@automovie/interface";
import { describe, test } from "vitest";
import { AutoMovieCoreChain } from "./AutoMovieCoreChain";
import { AutoMovieCoreComposition } from "./AutoMovieCoreComposition";

describe("AutoMovieCoreComposition", (): void => {
  interface IExtendedIntent extends IAutoMovieIntent {
    node: undefined;
    kind: string;
  }

  interface ICollidingAlignment extends IAutoMovieComposition.IAlignment {
    type: "parallel";
    anchor: string;
    offset: number;
    part: IAutoMovieComposition;
  }

  /**
   * `AutoMovieCoreComposition` builds composition nodes from parts: an intent
   * is wrapped, a node is kept, and a chain contributes its node.
   *
   * Scenarios:
   *
   * 1. `of` wraps an intent, keeps a node as it is and unwraps a chain.
   * 2. `sequence` and `parallel` turn every part into a node, in order.
   * 3. `at` anchors a part with a zero offset by default and carries the given
   *    offset, event and occurrence index.
   * 4. Extra intent and alignment fields cannot supply a node or overwrite an
   *    anchor, and `intent` wraps an intent explicitly.
   */
  test("AutoMovieCoreComposition builds composition nodes from parts: an intent is wrapped, a node is kept, and a chain contributes its node", (): void => {
    const act: IAutoMovieIntent = { subject: "a", capability: "reach" };
    const wrapped: IAutoMovieComposition = { type: "intent", intent: act };
    const nested: IAutoMovieComposition = { type: "sequence", parts: [wrapped] };

    assert.deepEqual([
        AutoMovieCoreComposition.sequence(act, nested),
        AutoMovieCoreComposition.parallel(nested, act),
      ], [
        { type: "sequence", parts: [wrapped, nested] },
        { type: "parallel", parts: [nested, wrapped] },
      ], "sequence and parallel take every part in order");
    assert.deepEqual([
        AutoMovieCoreComposition.at("k", act),
        AutoMovieCoreComposition.at("k", act, -0.5, {
          event: "impact",
          index: 1,
        }),
      ], [
        { type: "at", anchor: "k", offset: 0, part: wrapped },
        {
          type: "at",
          anchor: "k",
          offset: -0.5,
          part: wrapped,
          event: "impact",
          index: 1,
        },
      ], "at anchors a part, offset zero by default");

    const extended: IExtendedIntent = { ...act, node: undefined, kind: "other" };
    const realChain: IAutoMovieChain = AutoMovieCoreChain.of(nested);
    assert.ok(AutoMovieCoreComposition.of(extended).type === "intent" &&
        AutoMovieCoreComposition.intent(act).intent === act &&
        AutoMovieCoreComposition.of(nested) === nested &&
        AutoMovieCoreComposition.of(realChain) === nested, "the part's tag decides construction and keeps node identity");
    const colliding: ICollidingAlignment = {
      type: "parallel",
      anchor: "replacement",
      offset: 100,
      part: nested,
      event: "impact",
      index: 2,
      align: "hit",
    };
    assert.deepEqual(AutoMovieCoreComposition.at("earlier", act, -0.25, colliding), {
        type: "at",
        anchor: "earlier",
        offset: -0.25,
        part: wrapped,
        event: "impact",
        index: 2,
        align: "hit",
      }, "alignment contributes only its declared options");
  });
});
