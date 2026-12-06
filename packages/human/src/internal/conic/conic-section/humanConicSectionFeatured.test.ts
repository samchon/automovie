import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { humanConicSectionFeatured } from "./humanConicSectionFeatured";

describe("featured", () => {
  const base: IAutoMovieHumanConicSection.ILayout = {
    mirror: true,
    anchors: [
      { kind: "u", guide: true, mid: true },
      { kind: "m", level: 1 },
      { kind: "v", guide: true },
    ],
    least: 0.2,
  };
  const first: IAutoMovieHumanConicSection.IAnchor = {
    kind: "f",
    feature: "inflection",
  };
  const second: IAutoMovieHumanConicSection.IAnchor = {
    kind: "f",
    feature: "concave",
  };

  test("inserts runs after the original guide and frees the original median", () => {
    const result = humanConicSectionFeatured(
      base,
      [
        { after: 0, anchors: [first] },
        { after: 0, anchors: [second] },
      ],
      [1],
    );
    assert.deepEqual(result, {
      mirror: true,
      least: { type: "uniform", shoulder: 0.2 },
      anchors: [
        { kind: "u", guide: true, mid: true },
        first,
        second,
        { kind: "f", feature: "convex" },
        { kind: "v", guide: true },
      ],
    });
    assert.notEqual(result.anchors, base.anchors);
    assert.equal(base.anchors[1]!.kind, "m");
  });

  test("rejects minima tied to the old arcs and freeing a guide", () => {
    assert.throws(
      () => humanConicSectionFeatured({ ...base, least: [0.2, 0.3, 0.4] }, []),
      /least per arc does not carry over/,
    );
    assert.throws(
      () => humanConicSectionFeatured(base, [], [0]),
      /anchor 0 of the base is not a median/,
    );
  });
});
