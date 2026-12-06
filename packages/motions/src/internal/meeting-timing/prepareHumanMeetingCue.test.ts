import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";

import { prepareHumanMeetingCue } from "./prepareHumanMeetingCue";

describe("prepareHumanMeetingCue", () => {
  test("places one cue for the entity at the phases' named instant and nothing else", async () => {
    const context: IAutoMovieMotionHumanActionContext = motionActionContext(
      await humanFixtureBody("m-average"),
      {},
    );
    const phases: IAutoMovieMotionHumanMeeting.ICue["phases"] = AutoMovieMotionHumanPhases.sequence(
      context,
      {
        phases: [
          { name: "reach", length: 0.4 },
          { name: "hold", length: 0.3 },
        ],
      },
    );
    const props: IAutoMovieMotionHumanMeeting.ICue = {
      phases,
      entity: "door",
      name: "knock",
      at: "hold",
    };
    const part: IAutoMovieMotionHumanPreparedPart = prepareHumanMeetingCue(context, props);
    assert.deepEqual(part.cues, [{ entity: "door", name: "knock", time: phases.time("hold") }]);
    assert.deepEqual([part.tracks, part.events, part.holds], [[], [], []]);
  });
});
