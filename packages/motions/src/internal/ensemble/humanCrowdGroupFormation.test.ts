import type { IAutoMovieMotionHumanFormation } from "@automovie/interface";

import { assert, describe, it } from "../../../../../test/src/support/unit";

import { humanCrowdGroupFormation } from "./humanCrowdGroupFormation";

describe("humanCrowdGroupFormation", () => {
  const frame: IAutoMovieMotionHumanFormation.IFrame = {
    kind: "fixed",
    at: { x: 5, y: 0, z: 4 },
    heading: 0,
  };

  it("centres sparse peers abreast and widens their separation for wider shoulders", () => {
    const narrow = humanCrowdGroupFormation(frame, [0.125, 0.125], 0.03);
    const wide = humanCrowdGroupFormation(frame, [0.5, 0.5], 0.03);
    assert.equal(narrow.frame, frame);
    assert.deepEqual(narrow.blocks.map(({ offset }) => offset), [
      { lateral: -0.39, depth: 0 },
      { lateral: 0.39, depth: 0 },
    ]);
    assert.deepEqual(wide.blocks.map(({ offset }) => offset), [
      { lateral: -0.5, depth: 0 },
      { lateral: 0.5, depth: 0 },
    ]);
  });

  it("bends a denser trio around the same centre while retaining member order", () => {
    const dense = humanCrowdGroupFormation(frame, [0.125, 0.125, 0.125], 0.25);
    const [left, centre, right] = dense.blocks.map(({ offset }) => offset!);
    assert.ok(left!.lateral < centre!.lateral && centre!.lateral < right!.lateral);
    assert.ok(left!.depth < centre!.depth && right!.depth < centre!.depth);
    assert.ok(Math.abs(left!.lateral + centre!.lateral + right!.lateral) < 1e-12);
    assert.ok(Math.abs(left!.depth + centre!.depth + right!.depth) < 1e-12);
    assert.deepEqual(humanCrowdGroupFormation(frame, [0.125, 0.125, 0.125], 0.5), dense);
  });

  it("identifies unsupported group sizes, negative density and zero breadth", () => {
    assert.throws(() => humanCrowdGroupFormation(frame, [0.25], 0), { axis: "group.size", value: 1 });
    assert.throws(() => humanCrowdGroupFormation(frame, [0.25, 0.25], -1), { axis: "group.density", value: -1 });
    assert.throws(() => humanCrowdGroupFormation(frame, [0.25, 0], 0), { axis: "group.halfBreadths", value: 0 });
  });
});
