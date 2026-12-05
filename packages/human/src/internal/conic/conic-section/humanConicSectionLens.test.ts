import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanConicSectionLens } from "./humanConicSectionLens";

describe("humanConicSectionLens", () => {
  test("lays two face extremes on v = 0, each in its half-turn window, between two free end extremes", () => {
    assert.deepEqual(humanConicSectionLens(0), {
      mirror: false,
      anchors: [
        { kind: "u", mid: true, guide: true, window: [-Math.PI / 2, Math.PI / 2] },
        { kind: "v", guide: true, pick: "max" },
        { kind: "u", mid: true, guide: true, window: [Math.PI / 2, (3 * Math.PI) / 2] },
        { kind: "v", guide: true, pick: "min" },
      ],
    });
  });

  test("halves every quarter once per depth, the closing arc too", () => {
    const anchors: IAutoMovieHumanConicSection.IAnchor[] = humanConicSectionLens(2).anchors;
    assert.equal(anchors.length, 16);
    assert.deepEqual(
      anchors.slice(-4).map((anchor: IAutoMovieHumanConicSection.IAnchor): string => anchor.kind + (anchor.level ?? "")),
      ["v", "m2", "m1", "m2"],
    );
  });
});
