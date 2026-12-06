import type { IAutoMovieComposition, IAutoMovieIntent } from "@automovie/interface";

import { assert, describe, test } from "../../../../../test/src/support/unit";
import { syncHumanActionChain } from "./syncHumanActionChain";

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

describe("syncHumanActionChain", () => {
  test("wraps only the trailing action in an 'at' node while preserving earlier prefix actions", () => {
    const prefix = intentNode("ann", "walk");
    const target = intentNode("ann", "catch");
    const synced = syncHumanActionChain(
      { type: "sequence", parts: [prefix, target] },
      { of: "thrower", event: "release", offset: 0.15 },
    );

    assert.equal(synced.type, "sequence");
    if (synced.type !== "sequence") return;
    assert.equal(synced.parts.length, 2);
    assert.equal(synced.parts[0], prefix);
    assert.equal(synced.parts[1]?.type, "at");
    if (synced.parts[1]?.type !== "at") return;
    assert.equal(synced.parts[1].anchor, "thrower");
    assert.equal(synced.parts[1].event, "release");
    assert.equal(synced.parts[1].offset, 0.15);
  });

  test("rejects missing anchors, empty sequences, and double synchronization", () => {
    const single = { type: "sequence" as const, parts: [intentNode("ann", "stand")] };
    assert.throws(() => syncHumanActionChain(single, {}), /give `of` or `hit`/u);
    assert.throws(
      () => syncHumanActionChain({ type: "sequence", parts: [] }, { of: "cue" }),
      /append one first/u,
    );
    const once = syncHumanActionChain(single, { of: "cue" });
    assert.throws(() => syncHumanActionChain(once, { of: "cue2" }), /already synced/u);
  });
});
