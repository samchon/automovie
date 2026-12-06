import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../test/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareAuthoredHumanPhaseSequence } from "../phase-clock/prepareAuthoredHumanPhaseSequence";
import { turned } from "./turned";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("turned", () => {
  test("refuses an unplanted foot and emits a world leg track for a planted foot pivot", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const standing = motionActionContext(body, {});
    const phases = prepareAuthoredHumanPhaseSequence(standing, {
      phases: [{ name: "turn", length: 0.6, fixed: true, event: false }],
    });
    const unplanted = {
      ...standing,
      entry: {
        ...standing.entry,
        feet: {
          ...standing.entry.feet,
          left: { ...standing.entry.feet.left, planted: false },
        },
      },
    };
    assert.throws(
      () =>
        turned(
          unplanted,
          {
            phases,
            side: "left",
            point: "ball",
            start: "start",
            end: "end",
            angle: 30,
          },
          {
            command: "pivot",
            axis: "heading",
            stops: [0, 0.6],
            turn: (t: number): number => 50 * t,
          },
        ),
      (error: unknown): boolean =>
        error instanceof AutoMovieMotionHumanRefusal &&
        error.kind === "base" &&
        error.axis === "side" &&
        error.value === "left",
    );

    // Planted left foot turning 45 degrees about the ball emits a leftLeg limb track.
    const part = turned(
      standing,
      {
        phases,
        side: "left",
        point: "ball",
        start: "start",
        end: "end",
        angle: 45,
      },
      {
        command: "pivot",
        axis: "heading",
        stops: [0, 0.6],
        turn: (t: number): number => (45 * t) / 0.6,
      },
    );
    assert.equal(part.tracks.length, 1);
    assert.equal(part.tracks[0]!.type, "limb");
    if (part.tracks[0]!.type === "limb") {
      assert.equal(part.tracks[0]!.limb, "leftLeg");
      assert.equal(part.tracks[0]!.start, 0);
      assert.equal(part.tracks[0]!.end, 0.6);
    }
  });
});
