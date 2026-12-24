import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieAffordance, IAutoMovieAffordanceJoint } from "@automovie/interface";

import { articulationChain } from "./articulationChain";

const joint = (id: string, kind: IAutoMovieAffordanceJoint["kind"], follows?: string): IAutoMovieAffordance => ({
  id,
  kind,
  frame: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
  extent: null,
  ...(follows === undefined ? {} : { follows: { type: "ratio" as const, id: follows, ratio: 1 } }),
});

describe("articulationChain", (): void => {
  test("follows the coupling from an articulation to its leader", (): void => {
    const lid = joint("lid", "hinge", "latch");
    const latch = joint("latch", "knob");
    const byId = new Map([lid, latch].map((item) => [item.id, item]));
    assert.deepEqual(articulationChain(byId, "lid"), [lid, latch]);
    assert.deepEqual(articulationChain(byId, "latch"), [latch]);
  });

  test("rejects a missing link, a place that is no joint and a cycle", (): void => {
    const seat: IAutoMovieAffordance = { id: "seat", frame: joint("seat", "hinge").frame, extent: null };
    const a = joint("a", "hinge", "b");
    const b = joint("b", "hinge", "a");
    const orphan = joint("orphan", "hinge", "ghost");
    const byId = new Map([seat, a, b, orphan].map((item) => [item.id, item]));
    assert.equal(articulationChain(byId, "seat"), null);
    assert.equal(articulationChain(byId, "a"), null);
    assert.equal(articulationChain(byId, "orphan"), null);
    assert.equal(articulationChain(byId, "ghost"), null);
  });
});
