import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { requireHumanEntryPlanted } from "./requireHumanEntryPlanted";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("requireHumanEntryPlanted", () => {
  test("admits when every selected foot is planted and ignores unselected unplanted feet", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const standing: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
    );
    assert.doesNotThrow(() => requireHumanEntryPlanted(standing));
    const leftOnly: IAutoMovieMotionHumanActionContext = {
      ...standing,
      entry: {
        ...standing.entry,
        feet: {
          ...standing.entry.feet,
          right: { ...standing.entry.feet.right, planted: false },
        },
      },
    };
    assert.doesNotThrow(() => requireHumanEntryPlanted(leftOnly, ["left"]));
  });

  test("refuses unplanted selected feet in order with the required base alternative", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const standing: IAutoMovieMotionHumanActionContext = motionActionContext(
      body,
      {},
    );
    const airborne: IAutoMovieMotionHumanActionContext = {
      ...standing,
      entry: {
        ...standing.entry,
        feet: {
          left: { ...standing.entry.feet.left, planted: false },
          right: { ...standing.entry.feet.right, planted: false },
        },
      },
    };
    assert.throws(() => requireHumanEntryPlanted(airborne), {
      name: "HumanRefusal",
      kind: "base",
      axis: "base",
      value: ["left", "right"],
      feasible: { kind: "alternatives", values: ["left and right planted"] },
    });
    const rightUp: IAutoMovieMotionHumanActionContext = {
      ...standing,
      entry: {
        ...standing.entry,
        feet: {
          ...standing.entry.feet,
          right: { ...standing.entry.feet.right, planted: false },
        },
      },
    };
    assert.throws(() => requireHumanEntryPlanted(rightUp), {
      name: "HumanRefusal",
      kind: "base",
      axis: "base",
      value: ["right"],
    });
  });
});
