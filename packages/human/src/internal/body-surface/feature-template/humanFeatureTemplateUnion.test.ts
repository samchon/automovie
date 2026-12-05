import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMovieHumanFeatureTemplate } from "../../../generation/AutoMovieHumanFeatureTemplate";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanFeatureTemplateCurve } from "./humanFeatureTemplateCurve";
import { humanFeatureTemplateUnion } from "./humanFeatureTemplateUnion";

describe("humanFeatureTemplateUnion", () => {
  test("adds the heights of unjoined templates", () => {
    const a: AutoMovieHumanFeatureTemplate.ITemplate = bump("a", [0, 0, 0], 2);
    const b: AutoMovieHumanFeatureTemplate.ITemplate = bump("b", [3, 0, 0], 1);
    // Each is h (1 - r^2)^3 over a 10 by 4 mm footprint; at x = 0, b's r is 3 / 10.
    assert.ok(Math.abs(humanFeatureTemplateUnion([a, b], [0, 0, 0]) - (2 + 0.91 ** 3)) < 1e-15);
    assert.equal(humanFeatureTemplateUnion([], [0, 0, 0]), 0);
  });

  test("blends a branch into its stem by the cubic smooth maximum", () => {
    const stem: AutoMovieHumanFeatureTemplate.ITemplate = ridge("stem", [
      [-20, 0, 0],
      [0, 0, 0],
      [20, 0, 0],
    ]);
    const branch: AutoMovieHumanFeatureTemplate.ITemplate = {
      ...ridge("branch", [
        [0, 0, 0],
        [10, 10, 0],
        [20, 20, 0],
      ]),
      joins: { template: "stem", end: "start", blend: 1 },
    };
    // At the junction both read 2: the smooth maximum adds k / 6 at a zero difference, times the full share Q(2 / 1) = 1.
    assert.ok(Math.abs(humanFeatureTemplateUnion([stem, branch], [0, 0, 0]) - (2 + 1 / 6)) < 1e-12);
    // Far down the stem the branch reads 0 and its share Q(0) = 0 adds nothing.
    assert.ok(Math.abs(humanFeatureTemplateUnion([stem, branch], [-15, 0, 0]) - 2) < 1e-12);
    // Walking out along the stem and along the branch, the field moves without a step.
    for (const [start, end] of [
      [
        [-19, 0, 0],
        [19, 0, 0],
      ],
      [
        [0, 0, 0],
        [19, 19, 0],
      ],
    ] as [AutoMovieVector3Tuple, AutoMovieVector3Tuple][]) {
      let previous: number = humanFeatureTemplateUnion([stem, branch], start);
      for (let i: number = 1; i <= 1024; ++i) {
        const share: number = i / 1024;
        const actual: number = humanFeatureTemplateUnion([stem, branch], [
          start[0] + share * (end[0] - start[0]),
          start[1] + share * (end[1] - start[1]),
          0,
        ]);
        // Samples under 0.038 mm apart keep a slope of 1.3 under 0.05 mm; a missed blend steps by up to 1/6 mm.
        assert.ok(Math.abs(actual - previous) < 0.05);
        previous = actual;
      }
    }
  });

  test("refuses a join to an unlisted template or one standing to the other side", () => {
    const stem: AutoMovieHumanFeatureTemplate.ITemplate = ridge("stem", [
      [-20, 0, 0],
      [0, 0, 0],
      [20, 0, 0],
    ]);
    const branch: AutoMovieHumanFeatureTemplate.ITemplate = {
      ...ridge("branch", [
        [0, 0, 0],
        [10, 10, 0],
        [20, 20, 0],
      ]),
      joins: { template: "stem", end: "start", blend: 1 },
    };
    assert.throws(() => humanFeatureTemplateUnion([branch, stem], [0, 0, 0]), /not listed before it/);
    assert.throws(
      () => humanFeatureTemplateUnion([{ ...stem, height: -2 }, branch], [0, 0, 0]),
      /opposite sides/,
    );
  });
});

function bump(name: string, centre: AutoMovieVector3Tuple, height: number): AutoMovieHumanFeatureTemplate.ITemplate {
  return {
    name,
    class: "pad",
    segment: "test surface",
    centre,
    along: [1, 0, 0],
    across: [0, 1, 0],
    extent: { along: 10, across: 4 },
    height,
  };
}

function ridge(name: string, through: AutoMovieVector3Tuple[]): AutoMovieHumanFeatureTemplate.ITemplate {
  return humanFeatureTemplateCurve(through, {
    name,
    class: "pad",
    segment: "test surface",
    outward: [0, 0, 1],
    half: 3,
    height: 2,
  });
}
