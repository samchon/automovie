import type { IAutoMovieMotionChain, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { bindLeggedSwingFold } from "./bindLeggedSwingFold";

/** A free link along -Y, flexing about `flexion`. */
function link(name: string, flexion: IAutoMovieVector3 = { x: 2, y: 0, z: 0 }): IAutoMovieMotionChain.ILink {
  return {
    link: name,
    rest: { position: { x: 0, y: -0.3, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
    axes: { flexion, abduction: { x: 0, y: 0, z: 1 }, twist: { x: 0, y: 1, z: 0 } },
    limit: { type: "free" },
  };
}

const LEG: IAutoMovieMotionChain.ILink[] = ["shoulder", "upper", "lower", "cannon", "hoof"].map((name) => link(name));

describe("bindLeggedSwingFold", () => {
  test("binds the next-to-last link's unit flexion axis and direction", () => {
    assert.deepEqual(bindLeggedSwingFold(LEG, { link: "cannon", direction: -1 }), {
      index: 3,
      axis: { x: 1, y: 0, z: 0 },
      direction: -1,
    });
    assert.equal(bindLeggedSwingFold(LEG.slice(1), { link: "cannon", direction: 1 })!.index, 2);
  });

  test("refuses a fold on the chain's first or tip link", () => {
    // test_motions_legged_swing_fold scenario 4.
    assert.equal(bindLeggedSwingFold(LEG, { link: "shoulder", direction: 1 }), null);
    assert.equal(bindLeggedSwingFold(LEG, { link: "hoof", direction: 1 }), null);
    assert.equal(bindLeggedSwingFold(LEG, { link: "missing", direction: 1 }), null);
  });

  test("refuses chains of other lengths, a zero or missing axis and a bounded link", () => {
    assert.equal(bindLeggedSwingFold(LEG.slice(2), { link: "cannon", direction: 1 }), null);
    const flat: IAutoMovieMotionChain.ILink[] = [...LEG];
    flat[3] = link("cannon", { x: 0, y: 0, z: 0 });
    assert.equal(bindLeggedSwingFold(flat, { link: "cannon", direction: 1 }), null);
    const bare: IAutoMovieMotionChain.ILink[] = [...LEG];
    bare[3] = { link: "cannon", rest: LEG[3]!.rest, limit: { type: "free" } };
    assert.equal(bindLeggedSwingFold(bare, { link: "cannon", direction: 1 }), null);
    const bounded: IAutoMovieMotionChain.ILink[] = [...LEG];
    bounded[0] = { ...LEG[0]!, limit: { type: "cone", swing: 30, twist: { min: -10, max: 10 } } };
    assert.equal(bindLeggedSwingFold(bounded, { link: "cannon", direction: 1 }), null);
  });
});
