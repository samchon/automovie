import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanConicSectionBilateral } from "./humanConicSectionBilateral";

describe("humanConicSectionBilateral", () => {
  const kinds = (layout: IAutoMovieHumanConicSection.ILayout): string[] =>
    layout.anchors.map((anchor: IAutoMovieHumanConicSection.IAnchor): string => anchor.kind + (anchor.level ?? ""));

  test("lays a mirrored half of two median-line extremes about one side extreme", () => {
    assert.deepEqual(humanConicSectionBilateral(0), {
      mirror: true,
      anchors: [
        { kind: "u", mid: true, guide: true, window: [-Math.PI / 2, Math.PI / 2] },
        { kind: "v", guide: true, pick: "max" },
        { kind: "u", mid: true, guide: true, window: [Math.PI / 2, (3 * Math.PI) / 2] },
      ],
    });
  });

  test("halves the half's two arcs once per depth and adds no arc past its last extreme", () => {
    assert.deepEqual(kinds(humanConicSectionBilateral(1)), ["u", "m1", "v", "m1", "u"]);
    assert.deepEqual(kinds(humanConicSectionBilateral(2)), ["u", "m2", "m1", "m2", "v", "m2", "m1", "m2", "u"]);
  });
});
