import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { duckUnder } from "./duckUnder";

describe("duckUnder", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(body, {});
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(context, {
    approach: 0.6,
    hold: 0.5,
    release: 0.4,
  });
  const under = (height: number, extra: { margin?: number; lead?: number } = { margin: 0.05, lead: 0.2 }): IAutoMovieMotionHumanPreparedPart =>
    duckUnder(context, {
      phases,
      start: "contact",
      end: "release",
      edge: { type: "world", transform: { position: { x: 0, y: height, z: 0 }, rotation: { x: 1, y: 0, z: 0, w: 0 } } },
      ...extra,
    });
  const types = (part: IAutoMovieMotionHumanPreparedPart): string[] =>
    part.tracks.map((track: IAutoMovieMotionHumanPreparedTrack): string => (track.type === "joint" ? track.bone : track.type === "limb" ? track.limb : track.type));

  test("bows the spine, neck and head over the window widened by the lead", () => {
    const part: IAutoMovieMotionHumanPreparedPart = under(1.6);
    assert.deepEqual(types(part), ["spine", "chest", "upperChest", "neck", "head"]);
    for (const track of part.tracks) {
      assert.equal(track.start, phases.time("contact") - 0.2);
      assert.equal(track.end, Math.min(phases.end, phases.time("release") + 0.2));
    }
  });

  test("adds the root and both legs only when the duck drops the hips", () => {
    assert.deepEqual(types(under(1.0)).slice(5), ["root", "leftLeg", "rightLeg"]);
  });

  test("cites the shared margin and lead only when the caller gives none", () => {
    assert.equal(under(1.6).defaults.length, 0);
    assert.equal(under(1.6, {}).defaults.length, 2);
  });
});
