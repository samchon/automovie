import type { AutoMovieHumanFeatureTemplate } from "../../../generation/AutoMovieHumanFeatureTemplate";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanFeatureTemplateBetween } from "./humanFeatureTemplateBetween";

describe("humanFeatureTemplateBetween", () => {
  const span: AutoMovieHumanFeatureTemplate.ISpan = {
    name: "tendon",
    class: "tendon",
    segment: "test surface",
    outward: [0, 0, 3],
    half: 2,
    height: 1.5,
  };

  test("centres the template between its landmarks with a unit square frame", () => {
    const template: AutoMovieHumanFeatureTemplate.ITemplate = humanFeatureTemplateBetween([2, 1, 0], [2, 9, 0], span);
    assert.deepEqual(template.centre, [2, 5, 0]);
    assert.deepEqual(template.along, [0, 1, 0]);
    // across = unit(outward x along) = unit((0, 0, 3) x (0, 1, 0)) = (-1, 0, 0).
    assert.deepEqual(template.across, [-1, 0, 0]);
    assert.deepEqual(template.extent, { along: 4, across: 2 });
    assert.equal(template.height, 1.5);
    assert.equal("squareness" in template, false);
    assert.equal("flat" in template, false);
  });

  test("carries an authored squareness and plateau", () => {
    const template: AutoMovieHumanFeatureTemplate.ITemplate = humanFeatureTemplateBetween([0, 0, 0], [4, 0, 0], {
      ...span,
      squareness: 4,
      flat: 0.25,
    });
    assert.equal(template.squareness, 4);
    assert.equal(template.flat, 0.25);
  });

  test("refuses coincident landmarks and an outward direction along the span", () => {
    assert.throws(() => humanFeatureTemplateBetween([1, 1, 1], [1, 1, 1], span), /coincide/);
    assert.throws(() => humanFeatureTemplateBetween([0, 0, 0], [0, 0, 5], span), /runs along its span/);
  });
});
