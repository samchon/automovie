import type { IAutoMovieMotionHumanBody, IAutoMovieMotionHumanPrepared, IAutoMovieMotionHumanPreparedPosture } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanFloor } from "../../floor/AutoMovieMotionHumanFloor";

/** Read a required event at its action-relative second. */
function cue(plan: IAutoMovieMotionHumanPrepared, name: string): number {
  const found = plan.events.find((event): boolean => event.name === name);
  assert.ok(found, name);
  return found.time;
}

describe("floorBackwardRoll", () => {
  test("travels backward along the heading by the risen cue, ends standing and opens every cut there", async () => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
    const plan: IAutoMovieMotionHumanPrepared = AutoMovieMotionHumanFloor.backwardRoll(motionActionContext(body, {}, { seed: "floor-rows" }));
    const track = plan.tracks.find(
      (part): part is IAutoMovieMotionHumanPreparedPosture => part.type === "posture" && !part.over,
    );
    assert.ok(track);
    assert.equal(plan.ends?.kind, "standing");
    assert.ok(-1 * (track.read(cue(plan, "risen")).root.z - track.read(0).root.z) > 0);
    assert.deepEqual(plan.interrupts.any?.[0]?.window, { start: "risen", end: 1 });
  });
});
