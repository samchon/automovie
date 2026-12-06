import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { articulationChain } from "./articulationChain";

const affordance = (id: string, kind: IAutoMovieAffordance["kind"], follows?: string): IAutoMovieAffordance => ({
  id,
  kind,
  frame: { translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
  extent: null,
  ...(follows === undefined ? {} : { follows: { type: "ratio" as const, id: follows, ratio: 1 } }),
});

describe("articulationChain", (): void => {
  test("follows the coupling from an articulation to its leader", (): void => {
    const lid = affordance("lid", "hinge", "latch");
    const latch = affordance("latch", "knob");
    const byId = new Map([lid, latch].map((item) => [item.id, item]));
    assert.deepEqual(articulationChain(byId, "lid"), [lid, latch]);
    assert.deepEqual(articulationChain(byId, "latch"), [latch]);
  });

  test("rejects a missing link, a non-articulation and a cycle", (): void => {
    const seat = affordance("seat", "seat");
    const a = affordance("a", "hinge", "b");
    const b = affordance("b", "hinge", "a");
    const orphan = affordance("orphan", "hinge", "ghost");
    const byId = new Map([seat, a, b, orphan].map((item) => [item.id, item]));
    assert.equal(articulationChain(byId, "seat"), null);
    assert.equal(articulationChain(byId, "a"), null);
    assert.equal(articulationChain(byId, "orphan"), null);
    assert.equal(articulationChain(byId, "ghost"), null);
  });
});
