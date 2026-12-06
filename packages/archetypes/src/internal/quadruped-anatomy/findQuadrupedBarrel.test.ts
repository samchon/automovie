import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeDog } from "../../animals/AutoMovieArchetypeDog";
import { findQuadrupedBarrel } from "./findQuadrupedBarrel";

const DOG = AutoMovieArchetypeDog.create({ mass: 22, cohort: "pet" }, 43);

describe("findQuadrupedBarrel", (): void => {
  test("reads the trunk and the hindquarters as the record's barrel", (): void => {
    for (const id of ["trunk", "hindquarters"]) {
      const bar = findQuadrupedBarrel(DOG, id);
      assert.ok(bar !== undefined, id);
      assert.ok(bar.length > 0 && bar.section.halfWidth > 0 && bar.section.halfDepth > 0, id);
    }
  });

  test("reads no barrel of a round bar or an inherited key", (): void => {
    for (const id of ["neck", "head", "leftForeRadius", "toString"])
      assert.equal(findQuadrupedBarrel(DOG, id), undefined, id);
  });
});
