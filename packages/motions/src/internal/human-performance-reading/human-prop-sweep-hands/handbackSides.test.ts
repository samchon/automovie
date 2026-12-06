import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
} from "@automovie/interface";

import { standingPerformanceState } from "../../../../../../test/src/support/motions/standingPerformanceState";
import { assert, describe, test } from "../../../../../../test/src/support/unit";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { handbackSides } from "./handbackSides";

const REST_FRAME = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

function makeProp(subject: string): IAutoMovieMotionHumanProp {
  return { subject, frame: REST_FRAME, points: {} };
}

describe("handbackSides", () => {
  test("unions handback touching hands with active unmounted hand grips of the same performer, deduplicating sides and ignoring ended, worn, or mounted grips", async () => {
    const { state: base } = await standingPerformanceState([
      makeProp("racket"),
      makeProp("cup"),
      makeProp("hat"),
      makeProp("sheath"),
    ]);
    const gripsByProp: Record<
      string,
      readonly IAutoMovieMotionHumanPerformanceState.IGrip[]
    > = {
      racket: [
        { subject: "actor", side: "left", start: 0, end: 2 },
        { subject: "actor", side: "right", start: 0, end: 2 },
      ],
      cup: [{ subject: "actor", side: "left", start: 0, end: 0.5 }],
      hat: [{ subject: "actor", side: "left", start: 0, end: 2, bone: "head" }],
      sheath: [
        {
          subject: "actor",
          side: "left",
          start: 0,
          end: 2,
          mount: { prop: "racket", point: "tip" },
        },
      ],
    };
    const state: IHumanPerformanceState = {
      ...base,
      props: base.props.map(
        (
          entry: IAutoMovieMotionHumanPerformanceState.IPropState,
        ): IAutoMovieMotionHumanPerformanceState.IPropState => ({
          ...entry,
          grips: gripsByProp[entry.prop.subject] ?? [],
        }),
      ),
    };

    assert.deepEqual(
      handbackSides(state, {
        subject: "actor",
        time: 1.0,
        start: 0.5,
        hands: ["right"],
      }),
      ["right", "left"],
    );

    assert.deepEqual(
      handbackSides(state, {
        subject: "other",
        time: 1.0,
        start: 0.5,
        hands: ["left"],
      }),
      ["left"],
    );
  });
});
