import type { IAutoMovieComposition, IAutoMovieIntent } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { overlayHumanActionChain } from "./overlayHumanActionChain";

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
      first.parts[0].parts[1]?.type === "intent" && first.parts[0].parts[1].intent.overlay,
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
