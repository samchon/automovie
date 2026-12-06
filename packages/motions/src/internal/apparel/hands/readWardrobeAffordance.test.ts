import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
} from "@automovie/interface";

import {
  assert,
  describe,
  test,
} from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { readWardrobeAffordance } from "./readWardrobeAffordance";

const HANDLE: IAutoMovieAffordance = contact("collar", "handle");
const APERTURE: IAutoMovieAffordance = contact("collar", "aperture");
const CUFF: IAutoMovieAffordance = contact("cuff", "aperture");
const SECOND: IAutoMovieAffordance = contact("cuff", "aperture");

describe("readWardrobeAffordance", () => {
  test("returns the first declared contact with the id and any requested kind", () => {
    const prop: IAutoMovieMotionHumanPropReader["prop"] = wearable([
      HANDLE,
      APERTURE,
      CUFF,
      SECOND,
    ]);

    assert.equal(readWardrobeAffordance(prop, "collar"), HANDLE);
    assert.equal(readWardrobeAffordance(prop, "collar", "aperture"), APERTURE);
    assert.equal(readWardrobeAffordance(prop, "cuff", "aperture"), CUFF);
  });

  test("refuses an absent contact or one of another kind", () => {
    for (const [prop, id, kind] of [
      [wearable([HANDLE]), "cuff", undefined],
      [wearable([HANDLE]), "collar", "aperture"],
      [wearable(undefined), "collar", undefined],
    ] as const)
      assert.throws(
        () => readWardrobeAffordance(prop, id, kind),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "affordance" &&
          error.axis === "opening" &&
          error.value === id &&
          error.reason === "the wearable does not declare a compatible contact",
      );
  });
});

function contact(id: string, kind: IAutoMovieAffordance["kind"]): IAutoMovieAffordance {
  return {
    id,
    kind,
    extent: null,
    width: 0.1,
    height: 0.1,
    frame: {
      translation: { x: 0, y: 0, z: 0 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  } as IAutoMovieAffordance;
}

function wearable(
  affordances: readonly IAutoMovieAffordance[] | undefined,
): IAutoMovieMotionHumanPropReader["prop"] {
  return (
    affordances === undefined ? {} : { affordances }
  ) as IAutoMovieMotionHumanPropReader["prop"];
}
