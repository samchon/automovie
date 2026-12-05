import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanConicSectionLimb } from "./humanConicSectionLimb";

describe("humanConicSectionLimb", () => {
  const kinds = (layout: IAutoMovieHumanConicSection.ILayout): string[] =>
    layout.anchors.map((anchor: IAutoMovieHumanConicSection.IAnchor): string =>
      anchor.kind === "m" ? `m${anchor.level}` : `${anchor.kind}${anchor.pick}`,
    );

  test("lays four guiding extremes round the ring: u max, v max, u min, v min", () => {
    assert.deepEqual(humanConicSectionLimb(0), {
      mirror: false,
      anchors: [
        { kind: "u", guide: true, pick: "max" },
        { kind: "v", guide: true, pick: "max" },
        { kind: "u", guide: true, pick: "min" },
        { kind: "v", guide: true, pick: "min" },
      ],
    });
  });

  test("halves every arc once per depth by a median one level deeper", () => {
    assert.deepEqual(kinds(humanConicSectionLimb(1)), ["umax", "m1", "vmax", "m1", "umin", "m1", "vmin", "m1"]);
    const deep: string[] = kinds(humanConicSectionLimb(2));
    assert.equal(deep.length, 16);
    assert.deepEqual(deep.slice(0, 4), ["umax", "m2", "m1", "m2"]);
    assert.deepEqual(deep.slice(12), ["vmin", "m2", "m1", "m2"]);
  });
});
