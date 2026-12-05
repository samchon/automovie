import type { IAutoMovieHumanConicSection } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanConicSectionNest } from "./humanConicSectionNest";

describe("humanConicSectionNest", () => {
  const ring: IAutoMovieHumanConicSection.IAnchor[] = [{ kind: "u" }, { kind: "v" }, { kind: "u", pick: "min" }];
  const kinds = (anchors: IAutoMovieHumanConicSection.IAnchor[]): string[] =>
    anchors.map((anchor: IAutoMovieHumanConicSection.IAnchor): string => anchor.kind + (anchor.level ?? ""));

  test("halves a closed ring's every arc, its closing arc too, once per depth", () => {
    assert.deepEqual(kinds(humanConicSectionNest(ring, 1, true)), ["u", "m1", "v", "m1", "u", "m1"]);
    assert.deepEqual(kinds(humanConicSectionNest(ring, 2, true)).length, 12);
  });

  test("adds no arc past an open half's last anchor", () => {
    assert.deepEqual(kinds(humanConicSectionNest(ring, 2, false)), ["u", "m2", "m1", "m2", "v", "m2", "m1", "m2", "u"]);
  });

  test("returns a copy of the anchors at depth zero", () => {
    const nested: IAutoMovieHumanConicSection.IAnchor[] = humanConicSectionNest(ring, 0, true);
    assert.deepEqual(nested, ring);
    assert.notEqual(nested, ring);
  });
});
