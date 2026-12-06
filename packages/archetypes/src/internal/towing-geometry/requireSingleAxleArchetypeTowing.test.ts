import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import type { IArchetypeTowingSingleAxleSupport } from "./IArchetypeTowingSingleAxleSupport";
import { requireSingleAxleArchetypeTowing } from "./requireSingleAxleArchetypeTowing";

function refusedOnGround(error: unknown): boolean {
  return (
    error instanceof AutoMovieArchetypeRefusal &&
    error.archetype === "cart" &&
    error.axis === "ground" &&
    error.value === "hitch" &&
    error.feasible === null
  );
}

describe("requireSingleAxleArchetypeTowing", (): void => {
  const trailer = { archetype: "cart" };

  test("hands back a single-axle support as declared", (): void => {
    const support: IArchetypeTowingSingleAxleSupport = { kind: "singleAxle", axle: { x: 0, y: 0.6, z: -1.2 } };
    assert.equal(requireSingleAxleArchetypeTowing(trailer, "hitch", support), support);
  });

  test("refuses authored ground under a trailer that declares two grounded axles", (): void => {
    assert.throws(
      (): unknown =>
        requireSingleAxleArchetypeTowing(trailer, "hitch", {
          kind: "fixedGround",
          axle: { x: 0, y: 0.4, z: -1.5 },
          front: { pivot: { x: 0, y: 0.4, z: 0.5 }, turn: "frontAxle" },
        }),
      refusedOnGround,
    );
  });

  test("refuses authored ground under a trailer that declares no support", (): void => {
    assert.throws((): unknown => requireSingleAxleArchetypeTowing(trailer, "hitch", undefined), refusedOnGround);
  });
});
