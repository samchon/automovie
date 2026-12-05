import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanConicSectionOffsets } from "./humanConicSectionOffsets";
import { humanConicSectionUnits } from "./humanConicSectionUnits";

describe("humanConicSectionUnits", () => {
  const anchors: IAutoMovieHumanConicSection.IAnchor[] = [
    { kind: "u", guide: true, mid: true },
    { kind: "m", level: 1 },
    { kind: "i", level: 2 },
    { kind: "f", feature: "concave" },
    { kind: "v" },
  ];

  test("lists each anchor's fields in order, then one shoulder share per arc of a closed ring", () => {
    assert.deepEqual(humanConicSectionUnits({ mirror: false, anchors }), [
      "mm",
      "share",
      "share",
      "angle",
      "share",
      "mm",
      "angle",
      "mm",
      "mm",
      "share",
      "share",
      "share",
      "share",
      "share",
    ]);
  });

  test("counts one arc fewer for a mirrored half, and agrees with the offsets on where the shoulders start", () => {
    const layout: IAutoMovieHumanConicSection.ILayout = { mirror: true, anchors };
    const units: IAutoMovieHumanConicSection.Unit[] = humanConicSectionUnits(layout);
    const { shoulders } = humanConicSectionOffsets(layout);
    assert.equal(units.length, shoulders + anchors.length - 1);
    assert.ok(units.slice(shoulders).every((unit: IAutoMovieHumanConicSection.Unit): boolean => unit === "share"));
  });
});
