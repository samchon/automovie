import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieComposition,
  IAutoMovieMotionHumanPlaying,
} from "@automovie/interface";

import { preparedMotion } from "../test/motions/preparedMotion";
import type { AutoMovieMotionHumanChain } from "../../primitives/human/chain/AutoMovieMotionHumanChain";
import { AutoMovieMotionHumanChainCore } from "../../primitives/human/chain/AutoMovieMotionHumanChainCore";
import { joinHumanActionChains } from "./joinHumanActionChains";

function intentNode(subject: string, capability: string): IAutoMovieComposition {
  return {
    type: "intent",
    intent: {
      subject,
      capability,
      parameters: {},
    },
  };
}

describe("joinHumanActionChains", () => {
  test("sequences parallel performer prefixes before their parallel shared act and rejects duplicate subjects", () => {
    const annPrefix = intentNode("ann", "approach");
    const bobPrefix = intentNode("bob", "wait");
    const playing: IAutoMovieMotionHumanPlaying<{ role: string }> = {
      name: "shake",
      params: { role: "lead" },
      template: () => preparedMotion.of([]),
    };
    const annPart: AutoMovieMotionHumanChain.IPart<{ role: string }> = {
      chain: new AutoMovieMotionHumanChainCore("ann", annPrefix),
      playing,
    };
    const bobPart: AutoMovieMotionHumanChain.IPart<{ role: string }> = {
      chain: new AutoMovieMotionHumanChainCore("bob", bobPrefix),
      playing,
    };

    const joined = joinHumanActionChains([annPart, bobPart], (subject, item) =>
      intentNode(subject, `${subject}:${item.name ?? "act"}`),
    );

    assert.equal(joined.node.type, "sequence");
    if (joined.node.type !== "sequence") return;
    assert.equal(joined.node.parts.length, 2);
    assert.deepEqual(joined.node.parts[0], {
      type: "parallel",
      parts: [annPrefix, bobPrefix],
    });
    assert.equal(joined.node.parts[1]?.type, "parallel");

    assert.throws(
      () =>
        joinHumanActionChains(
          [annPart, { ...bobPart, chain: new AutoMovieMotionHumanChainCore("ann", bobPrefix) }],
          (subject) => intentNode(subject, "act"),
        ),
      /one person takes two parts/u,
    );
  });
});
