import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { AutoMovieHumanFeatureTemplate } from "../../../generation/AutoMovieHumanFeatureTemplate";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanFeatureTemplateCurve } from "./humanFeatureTemplateCurve";

describe("humanFeatureTemplateCurve", () => {
  const span: AutoMovieHumanFeatureTemplate.ISpan = {
    name: "ridge",
    class: "pad",
    segment: "test surface",
    outward: [0, 0, 1],
    half: 3,
    height: 2,
  };

  test("centres a ridge at its line's arc midpoint, along the tangent there", () => {
    const through: AutoMovieVector3Tuple[] = [
      [0, 0, 0],
      [10, 0, 0],
      [40, 0, 0],
    ];
    const template: AutoMovieHumanFeatureTemplate.ITemplate = humanFeatureTemplateCurve(through, span);
    // The natural spline of collinear landmarks is the line, so the arc midpoint is x = 20.
    assert.ok(Math.abs(template.centre[0] - 20) < 1e-9);
    assert.deepEqual(template.along, [1, 0, 0]);
    assert.deepEqual(template.across, [0, 1, 0]);
    assert.ok(Math.abs(template.extent.along - 20) < 1e-12);
    assert.equal(template.extent.across, 3);
    assert.deepEqual(template.through, through);
    assert.notEqual(template.through![0], through[0]);
  });

  test("lies on a symmetric arc's axis at its middle", () => {
    const template: AutoMovieHumanFeatureTemplate.ITemplate = humanFeatureTemplateCurve(
      [
        [-3, 0, 0],
        [0, 1, 0],
        [3, 0, 0],
      ],
      span,
    );
    // Mirror symmetry in x = 0 puts the arc midpoint on the apex landmark with a tangent along +x.
    assert.ok(Math.abs(template.centre[0]) < 1e-9);
    assert.ok(Math.abs(template.centre[1] - 1) < 1e-9);
    assert.ok(Math.abs(template.along[0] - 1) < 1e-9);
  });

  test("refuses an outward direction along the centre line", () => {
    assert.throws(
      () =>
        humanFeatureTemplateCurve(
          [
            [0, 0, 0],
            [0, 0, 1],
            [0, 0, 2],
          ],
          span,
        ),
      /runs along its centre line/,
    );
  });
});
