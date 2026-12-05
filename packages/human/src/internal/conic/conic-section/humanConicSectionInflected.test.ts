import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanConicSectionInflected } from "./humanConicSectionInflected";
import { humanConicSectionLimb } from "./humanConicSectionLimb";

describe("humanConicSectionInflected", () => {
  const kinds = (layout: IAutoMovieHumanConicSection.ILayout): string[] =>
    layout.anchors.map((anchor: IAutoMovieHumanConicSection.IAnchor): string => anchor.kind + (anchor.level ?? ""));

  test("adds an inflection, median, inflection groove after each selected limb anchor, one and two levels deeper", () => {
    assert.deepEqual(kinds(humanConicSectionInflected(1, [0, 4])), [
      "u",
      "i2",
      "m3",
      "i2",
      "m1",
      "v",
      "m1",
      "u",
      "i2",
      "m3",
      "i2",
      "m1",
      "v",
      "m1",
    ]);
  });

  test("reads the plain limb when no anchor is selected", () => {
    assert.deepEqual(humanConicSectionInflected(2, []), humanConicSectionLimb(2));
  });
});
