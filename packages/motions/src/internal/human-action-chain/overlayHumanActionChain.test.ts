import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieComposition } from "@automovie/interface";

import { overlayHumanActionChain } from "./overlayHumanActionChain";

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

describe("overlayHumanActionChain", () => {
  test("groups the carrier intent with marked overlays in parallel and stacks multiple overlays on one carrier", () => {
    const carrier = intentNode("ann", "walk");
    const first = overlayHumanActionChain(
      { subject: "ann", node: { type: "sequence", parts: [carrier] } },
      () => intentNode("ann", "wave"),
    );
    assert.equal(first.type, "sequence");
    if (first.type !== "sequence") return;
    assert.equal(first.parts[0]?.type, "parallel");
    if (first.parts[0]?.type !== "parallel") return;
    assert.equal(first.parts[0].parts.length, 2);
    assert.equal(
      first.parts[0].parts[1]?.type === "intent" &&
        first.parts[0].parts[1].intent.parameters?.over,
      true,
    );

    const second = overlayHumanActionChain(
      { subject: "ann", node: first },
      () => intentNode("ann", "look"),
    );
    assert.equal(second.type, "sequence");
    if (second.type !== "sequence") return;
    assert.equal(second.parts[0]?.type, "parallel");
    if (second.parts[0]?.type !== "parallel") return;
    assert.equal(second.parts[0].parts.length, 3);
    assert.equal(
      second.parts[0].parts[2]?.type === "intent" &&
        second.parts[0].parts[2].intent.parameters?.over,
      true,
    );
  });

  test("rejects empty chains and already-synchronized trailing actions", () => {
    assert.throws(
      () =>
        overlayHumanActionChain({ subject: "ann", node: { type: "sequence", parts: [] } }, () =>
          intentNode("ann", "wave"),
        ),
      /append one first/u,
    );
    assert.throws(
      () =>
        overlayHumanActionChain(
          {
            subject: "ann",
            node: {
              type: "sequence",
              parts: [{ type: "at", anchor: "cue", offset: 0, part: intentNode("ann", "walk") }],
            },
          },
          () => intentNode("ann", "wave"),
        ),
      /put the overlays on it first, then sync it/u,
    );
  });
});
