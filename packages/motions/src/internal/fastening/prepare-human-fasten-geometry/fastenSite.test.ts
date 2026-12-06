import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { testAffordance } from "../../../../../../tooling/test-runner/src/support/motions/testAffordance";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { ORIGIN } from "../../reference-frames/ORIGIN";
import { fastenSite } from "./fastenSite";

const THUMB: IAutoMovieAffordance = testAffordance("thumb", "surface", {
  x: 0,
  y: 0.004,
  z: 0,
});
const INDEX: IAutoMovieAffordance = testAffordance("index", "surface", {
  x: 0,
  y: -0.004,
  z: 0,
});
const READER: IAutoMovieMotionHumanPropReader = {
  prop: {
    subject: "fastener",
    frame: ORIGIN,
    points: {},
    affordances: [THUMB, INDEX],
  },
  frame: (): IAutoMovieRigidTransform => ORIGIN,
};

describe("fastenSite", () => {
  test("reads the affordance named by the id among the prop's others", () => {
    assert.equal(fastenSite(READER, "thumb", "fastener.pull"), THUMB);
    assert.equal(fastenSite(READER, "index", "fastener.pull"), INDEX);
  });

  test("refuses an undeclared id on the asked axis", () => {
    for (const reader of [
      READER,
      { ...READER, prop: { ...READER.prop, affordances: undefined } },
    ])
      assert.throws(
        (): unknown => fastenSite(reader, "opening", "fastener.opening"),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "affordance" &&
          error.axis === "fastener.opening" &&
          error.value === "opening",
      );
  });
});
