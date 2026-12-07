import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieComposition } from "@automovie/interface";

import { cutHumanActionChain } from "./cutHumanActionChain";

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

describe("cutHumanActionChain", () => {
  test("attaches until to the final intent while preserving earlier sequence parts", () => {
    const first = intentNode("ann", "walk");
    const second = intentNode("ann", "stand");
    const until = { type: "anchor-event" as const, of: "cueTrack", event: "bell" };
    const cut = cutHumanActionChain(
      { type: "sequence", parts: [first, second] },
      until,
    );

    assert.equal(cut.type, "sequence");
    if (cut.type !== "sequence") return;
    assert.equal(cut.parts.length, 2);
    assert.equal(cut.parts[0], first);
    assert.equal(cut.parts[1]?.type, "intent");
    if (cut.parts[1]?.type !== "intent") return;
    assert.deepEqual(cut.parts[1].intent.until, until);
  });

  test("rejects empty sequences and already-synchronized trailing actions", () => {
    assert.throws(
      () =>
        cutHumanActionChain(
          { type: "sequence", parts: [] },
          { type: "anchor-event", of: "cue", event: "bell" },
        ),
      /append one first/u,
    );
    assert.throws(
      () =>
        cutHumanActionChain(
          {
            type: "sequence",
            parts: [{ type: "at", anchor: "cue", offset: 0, part: intentNode("ann", "stand") }],
          },
          { type: "anchor-event", of: "cue2", event: "bell" },
        ),
      /cut it first, then sync it/u,
    );
  });
});
