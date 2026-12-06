import type { IAutoMovieComposition, IAutoMovieIntent } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { cutHumanActionChain } from "./cutHumanActionChain";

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

describe("cutHumanActionChain", () => {
  test("attaches until to the final intent while preserving earlier sequence parts", () => {
    const first = intentNode("ann", "walk");
    const second = intentNode("ann", "stand");
    const cut = cutHumanActionChain(
      { type: "sequence", parts: [first, second] },
      { of: "cueTrack", event: "bell" },
    );

    assert.equal(cut.type, "sequence");
    if (cut.type !== "sequence") return;
    assert.equal(cut.parts.length, 2);
    assert.equal(cut.parts[0], first);
    assert.equal(cut.parts[1]?.type, "intent");
    if (cut.parts[1]?.type !== "intent") return;
    assert.deepEqual(cut.parts[1].intent.until, { of: "cueTrack", event: "bell" });
  });

  test("rejects empty sequences and already-synchronized trailing actions", () => {
    assert.throws(
      () => cutHumanActionChain({ type: "sequence", parts: [] }, { of: "cue" }),
      /append one first/u,
    );
    assert.throws(
      () =>
        cutHumanActionChain(
          {
            type: "sequence",
            parts: [{ type: "at", anchor: "cue", offset: 0, part: intentNode("ann", "stand") }],
          },
          { of: "cue2" },
        ),
      /cut it first, then sync it/u,
    );
  });
});
