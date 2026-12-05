import type { IAutoMovieHumanSegmentFrame } from "@automovie/interface";

import type { AutoMovieHumanFeatureTemplate } from "../../../generation/AutoMovieHumanFeatureTemplate";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanFeatureTemplatePlace } from "./humanFeatureTemplatePlace";

describe("humanFeatureTemplatePlace", () => {
  test("maps the centre as a point and the directions as vectors through the segment frame", () => {
    const template: AutoMovieHumanFeatureTemplate.ITemplate = {
      name: "pad",
      class: "pad",
      segment: "test surface",
      centre: [1, 2, 3],
      along: [1, 0, 0],
      across: [0, 1, 0],
      extent: { along: 4, across: 2 },
      height: 1,
    };
    // A quarter turn about +Z: x -> y, y -> -x, then a translation.
    const frame: IAutoMovieHumanSegmentFrame = {
      origin: [10, 20, 30],
      axes: [
        [0, 1, 0],
        [-1, 0, 0],
        [0, 0, 1],
      ],
    };
    const placed: AutoMovieHumanFeatureTemplate.IPlaced = humanFeatureTemplatePlace(template, frame);
    const expected: AutoMovieHumanFeatureTemplate.IPlaced = {
      centre: [8, 21, 33],
      along: [0, 1, 0],
      across: [-1, 0, 0],
      // (0, 1, 0) x (-1, 0, 0) = (0, 0, 1): the rotation keeps the right-handed normal.
      normal: [0, 0, 1],
    };
    for (const key of ["centre", "along", "across", "normal"] as const)
      expected[key].forEach((value: number, i: number): void => assert.ok(Math.abs(placed[key][i]! - value) < 1e-15));
  });
});
