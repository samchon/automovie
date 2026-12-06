import type { IAutoMovieAffordance } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { lieOnSurfaceSite } from "./lieOnSurfaceSite";

function affordance(id: string, kind: IAutoMovieAffordance["kind"]): IAutoMovieAffordance {
  return {
    id,
    kind,
    frame: { translation: { x: 0, y: 0.5, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 } },
    extent: null,
  };
}

describe("lieOnSurfaceSite", () => {
  const reader = { prop: { affordances: [affordance("leftSide", "seat"), affordance("mattress", "surface"), affordance("rightSide", "seat")] } };

  test("finds the affordance named with the kind asked for", () => {
    assert.equal(lieOnSurfaceSite(reader, "mattress", "surface").id, "mattress");
    assert.equal(lieOnSurfaceSite(reader, "rightSide", "seat").id, "rightSide");
  });

  test("refuses a missing name, or a name of another kind, on its axis", () => {
    for (const [id, kind, axis] of [
      ["mattress", "seat", "edge"],
      ["leftSide", "surface", "surface"],
      ["pillow", "surface", "surface"],
    ] as const)
      assert.throws(
        () => lieOnSurfaceSite(reader, id, kind),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "affordance" &&
          error.axis === axis &&
          error.value === id,
      );
    assert.throws(() => lieOnSurfaceSite({ prop: {} }, "mattress", "surface"), AutoMovieMotionHumanRefusal);
  });
});
