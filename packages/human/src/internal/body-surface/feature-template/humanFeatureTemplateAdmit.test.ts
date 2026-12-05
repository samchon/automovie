import type { AutoMovieHumanFeatureTemplate } from "../../../generation/AutoMovieHumanFeatureTemplate";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanFeatureTemplateAdmit } from "./humanFeatureTemplateAdmit";

describe("humanFeatureTemplateAdmit", () => {
  const bump: AutoMovieHumanFeatureTemplate.ITemplate = {
    name: "pad",
    class: "pad",
    segment: "test surface",
    centre: [0, 0, 0],
    along: [1, 0, 0],
    across: [0, 1, 0],
    extent: { along: 10, across: 4 },
    height: 1,
  };
  const ridge: AutoMovieHumanFeatureTemplate.ITemplate = {
    ...bump,
    extent: { along: 20, across: 4 },
    through: [
      [-20, 0, 0],
      [0, 0, 0],
      [20, 0, 0],
    ],
  };

  test("admits a well-formed bump, plateau, ridge and join", () => {
    for (const template of [
      bump,
      { ...bump, squareness: 4, flat: 0.5 },
      { ...bump, sides: [4, 6], flat: 0 } as AutoMovieHumanFeatureTemplate.ITemplate,
      ridge,
      { ...ridge, flat: 0.2, varying: { heights: [1, 2, 3], sides: [[3, 3], [4, 5], [5, 5]] } } as AutoMovieHumanFeatureTemplate.ITemplate,
      { ...ridge, joins: { template: "stem", end: "end", blend: 0.5 } } as AutoMovieHumanFeatureTemplate.ITemplate,
    ])
      assert.doesNotThrow(() => humanFeatureTemplateAdmit(template));
  });

  test("refuses each malformed field at its own boundary", () => {
    const cases: [Partial<AutoMovieHumanFeatureTemplate.ITemplate>, RegExp][] = [
      [{ along: [1, 1e-8, 0] }, /unit and square/],
      [{ across: [0.6, 0.8, 0] }, /unit and square/],
      [{ extent: { along: 0, across: 4 } }, /extents .* must be positive/],
      [{ extent: { along: 10, across: -1 } }, /extents .* must be positive/],
      [{ squareness: 1.5, flat: 0 }, /squareness .* at least 2/],
      [{ flat: -0.1 }, /plateau .* \[0, 1\)/],
      [{ flat: 1 }, /plateau .* \[0, 1\)/],
      [{ squareness: 3 }, /squared footprint .* takes a plateau/],
      [{ sides: [0, 4], flat: 0 }, /sides of pad must be positive/],
      [{ sides: [4, -1], flat: 0 }, /sides of pad must be positive/],
      [{ sides: [3, 4], flat: 0 }, /across extent .* its first side/],
      [{ sides: [4, 6] }, /unequal sides of pad/],
      [{ varying: { heights: [1], sides: [[1, 1]] } }, /only a ridge/],
      [{ joins: { template: "stem", end: "start", blend: 1 } }, /only a ridge/],
    ];
    for (const [change, message] of cases)
      assert.throws(() => humanFeatureTemplateAdmit({ ...bump, ...change }), message);
  });

  test("refuses a ridge whose sizes or join break its line", () => {
    const cases: [Partial<AutoMovieHumanFeatureTemplate.ITemplate>, RegExp][] = [
      [{ extent: { along: 19.9, across: 4 } }, /half its centre line's arc length/],
      [{ varying: { heights: [1, 2], sides: [[3, 3], [4, 4], [5, 5]] }, flat: 0.2 }, /one height and one pair/],
      [{ varying: { heights: [1, -2, 3], sides: [[3, 3], [4, 4], [5, 5]] }, flat: 0.2 }, /stand to one side/],
      [{ varying: { heights: [1, 2, 3], sides: [[3, 3], [0, 4], [5, 5]] }, flat: 0.2 }, /sides along pad must be positive/],
      [{ varying: { heights: [1, 2, 3], sides: [[3, 3], [4, 5], [5, 5]] } }, /unequal sides along pad/],
      [{ joins: { template: "stem", end: "start", blend: 0 } }, /blend .* must be positive/],
    ];
    for (const [change, message] of cases)
      assert.throws(() => humanFeatureTemplateAdmit({ ...ridge, ...change }), message);
  });
});
