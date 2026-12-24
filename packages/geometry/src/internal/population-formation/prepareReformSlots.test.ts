import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMoviePopulationLayout, IAutoMoviePopulationPlacement } from "@automovie/interface";

import { prepareReformSlots } from "./prepareReformSlots";

// Two files 2 m apart; slot 1 rests 1 m right of the anchor.
const LINE: IAutoMoviePopulationLayout = { kind: "grid", rows: 1, columns: 2, spacing: { x: 2, z: 1 } };
// One file of two ranks 3 m apart; slot 1 stands 3 m in front of the anchor.
const COLUMN: IAutoMoviePopulationLayout = { kind: "grid", order: "columns", rows: 2, columns: 1, spacing: { x: 1, z: 3 } };

const FORMATION: IAutoMoviePopulationPlacement = {
  id: "unit",
  count: 2,
  layout: LINE,
  seed: 1,
  anchor: { x: 10, y: 2, z: 0 },
  facingDeg: 0,
};

describe("prepareReformSlots", () => {
  test("places members at rest and leaves them there without reforms", () => {
    const slots = prepareReformSlots(FORMATION, []);
    const rest = slots.rest(1);
    assert.deepEqual(rest, { x: 11, y: 2, z: 0 });
    assert.equal(slots.prepareMember(1, rest)({ index: 0, progress: 0.5 }), rest);
  });

  test("moves a member between the two layouts' slots by reform progress", () => {
    const slots = prepareReformSlots(FORMATION, [{ layout: COLUMN }]);
    const resting = slots.rest(1);
    const member = slots.prepareMember(1, resting);
    assert.equal(member(null), resting);
    assert.deepEqual(member({ index: 0, progress: 0 }), { x: 11, y: 2, z: 0 });
    assert.deepEqual(member({ index: 0, progress: 0.5 }), { x: 10.5, y: 2, z: 1.5 });
    assert.deepEqual(member({ index: 0, progress: 1 }), { x: 10, y: 2, z: 3 });
  });

  test("starts a chained reform from its named layout", () => {
    const slots = prepareReformSlots(FORMATION, [{ layout: COLUMN }, { fromLayout: COLUMN, layout: LINE }]);
    const member = slots.prepareMember(1, slots.rest(1));
    assert.deepEqual(member({ index: 1, progress: 0 }), { x: 10, y: 2, z: 3 });
    assert.deepEqual(member({ index: 1, progress: 1 }), { x: 11, y: 2, z: 0 });
  });
});
