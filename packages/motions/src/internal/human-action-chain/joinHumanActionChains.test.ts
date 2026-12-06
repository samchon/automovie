import type { IAutoMovieComposition, IAutoMovieIntent } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import type { AutoMovieMotionHumanChain } from "../../chain/AutoMovieMotionHumanChain";
import { joinHumanActionChains } from "./joinHumanActionChains";

function intentNode(subject: string, name: string): IAutoMovieComposition {
  return {
    type: "intent",
    intent: {
      subject,
      name,
      params: {},
      plan: (() => {
        throw new Error("unprepared");
      }) as unknown as IAutoMovieIntent["plan"],
    },
  };
}

describe("joinHumanActionChains", () => {
  test("sequences parallel performer prefixes before their parallel shared act and rejects duplicate subjects", () => {
    const annPrefix = intentNode("ann", "approach");
    const bobPrefix = intentNode("bob", "wait");
    const annPart = {
      chain: { subject: "ann", node: annPrefix },
      playing: { name: "shake" },
    } as unknown as AutoMovieMotionHumanChain.IPart<{ role: string }>;
    const bobPart = {
      chain: { subject: "bob", node: bobPrefix },
      playing: { name: "shake" },
    } as unknown as AutoMovieMotionHumanChain.IPart<{ role: string }>;

    const joined = joinHumanActionChains([annPart, bobPart], (subject, playing) =>
      intentNode(subject, `${subject}:${playing.name ?? "act"}`),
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
        joinHumanActionChains([annPart, { ...bobPart, chain: { subject: "ann", node: bobPrefix } }], (subject) =>
          intentNode(subject, "act"),
        ),
      /one person takes two parts/u,
    );
  });
});
