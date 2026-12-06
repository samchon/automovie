import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPrepared,
  IAutoMovieMotionHumanPreparedPosture,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanFloor } from "../../floor/AutoMovieMotionHumanFloor";

describe("floorGetUp", () => {
  test("rises from a face-down pose past the roll, palms first, and ends standing", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const lying: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanFloor.lieDown(
      motionActionContext<IAutoMovieMotionHumanLieDown.IParams>(
        body,
        { kind: "prone", hold: 0.75 },
        { seed: "prone-floor-plan" },
      ),
    );
    const base = lying.tracks.find(
      (track): track is IAutoMovieMotionHumanPreparedPosture => track.type === "posture" && !track.over,
    );
    assert.ok(base);
    const terminal: IAutoMovieMotionHumanPosture = base.read(base.end);
    const rise: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanFloor.getUp(
      motionActionContext(body, {}, { posture: terminal, base: { kind: "lying" }, supports: [] }),
    );
    assert.deepEqual(
      rise.events.map(({ name }) => name).filter((name) => name !== "start" && name !== "end"),
      ["palmsDown", "handsAndKnees", "halfKneeling", "standing"],
    );
    assert.equal(rise.ends?.kind, "standing");
    assert.equal(rise.decisive, "standing");
  });
});
