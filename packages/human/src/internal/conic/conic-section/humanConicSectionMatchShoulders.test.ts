import type {
  IAutoMovieHumanConicSection,
  IAutoMovieViewChain,
} from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanConicSectionLimb } from "./humanConicSectionLimb";
import { humanConicSectionMatchShoulders } from "./humanConicSectionMatchShoulders";

describe("matchShoulders", () => {
  const input: IAutoMovieViewChain.IInput = {
    points: [
      [3, 0],
      [0, 2],
      [-3, 0],
      [0, -2],
    ],
    tangents: [
      [0, 1],
      [-1, 0],
      [0, -1],
      [1, 0],
    ],
    shoulders: [0.45, 0.45, 0.5, 0.25],
  };
  const layout = humanConicSectionLimb(0);

  test("preserves the closing arc pair at zero share", () => {
    assert.deepEqual(humanConicSectionMatchShoulders(input, layout, 3, 0), [0.5, 0.25]);
  });

  test("matches the closing pair at the geometric-mean curvature", () => {
    const before = structuredClone(input);
    const shoulders = humanConicSectionMatchShoulders(input, layout, 3, 1);
    // Equal triangle factors with weights 1 and 1/3 meet at weight 1/√3.
    const expected = 1 / (1 + Math.sqrt(3));
    for (const shoulder of shoulders)
      assert(Math.abs(shoulder - expected) < 1e-12);
    assert.deepEqual(input, before);
  });

  test("uses the two arcs' own minimum shoulders when they exceed the match", () => {
    const limited: IAutoMovieHumanConicSection.ILayout = {
      ...layout,
      least: { type: "perArc", shoulders: [0.1, 0.1, 0.65, 0.7] },
    };
    assert.deepEqual(humanConicSectionMatchShoulders(input, limited, 3, 1), [0.65, 0.7]);
  });
});
