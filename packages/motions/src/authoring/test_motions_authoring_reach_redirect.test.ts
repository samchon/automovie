import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import { AutoMovieMotionHumanAuthoring } from "@automovie/motions";
import { TestValidator } from "@nestia/e2e";

import { AutoMovieMotionHumanPhases } from "./AutoMovieMotionHumanPhases";
import { AutoMovieMotionHumanReach } from "./AutoMovieMotionHumanReach";
import { prepareReadPreparedVector } from "../internal/prepared-track-sampling/prepareReadPreparedVector";
import { humanFixtureBody } from "../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { motionActionContext } from "../../../../tooling/test-runner/src/support/motions/motionActionContext";
import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { preparedCurve } from "../../../../tooling/test-runner/src/support/motions/preparedCurve";
import { preparedMotion } from "../../../../tooling/test-runner/src/support/motions/preparedMotion";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * A redirect adds a minimum-jerk submovement from the old target to the new
 * to the ongoing reach.
 *
 * On a trained m-average performer standing facing +Z, whose posture so far
 * holds the right arm's goal with its palm contact at a fixed point, the reach
 * redirected at `contact` to a world point 0.2 m to the side and 0.1 m up:
 *
 * 1. Before the instant the goal is untouched.
 * 2. Half the stated 0.2 s later the goal has moved half the step (the
 *    minimum-jerk profile's midpoint), its bend with it.
 * 3. From the stated time on the goal has moved the whole step, from the old
 *    contact point to the new target, and stays there.
 * 4. With no time, the submovement takes 1.875 times the step over a daily
 *    reach's 0.55 m/s peak.
 * 5. The part is one `reach`-stage modifier on the right arm named
 *    `reach.redirect rightArm contact`.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios name the onset, the midpoint, the end, the default time and the part's shape.
 * @evidence contracts/development/testing.md#behavioral-verification Prepares and writes the owner's modifier on a posture carrying an arm goal.
 * @evidence contracts/development/testing.md#independent-expectations The step is the new point less the old contact by hand, and the minimum-jerk midpoint is one half by symmetry.
 */
export async function test_motions_authoring_reach_redirect(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context: IAutoMovieMotionHumanActionContext = motionActionContext(
    body,
    {},
  );
  const phases: IAutoMovieMotionHumanPhases = AutoMovieMotionHumanPhases.of(
    context,
    { approach: 0.5, hold: 1.0, release: 0.5 },
  );
  const old = { x: -0.2, y: 1.2, z: 0.4 };
  const step = { x: -0.2, y: 0.1, z: 0 };
  const aim = AutoMovieEngineVector3.add(old, step);
  const held = preparedMotion.part({
    tracks: [
      {
        type: "limb",
        limb: "rightArm",
        start: 0,
        end: phases.end,
        position: preparedCurve.held(old.x, old.y, old.z),
        rotation: preparedCurve.yaw(phases.end, 0),
        swivel: preparedCurve.held(0),
        twist: preparedCurve.held(0),
      },
    ],
  });
  const owner = AutoMovieMotionHumanAuthoring.over(context, [held]);
  function redirect(duration?: number) {
    const part = AutoMovieMotionHumanReach.redirect(owner, {
      phases,
      limb: "rightArm",
      side: "right",
      time: "contact",
      target: {
        type: "world",
        transform: {
          position: aim,
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      },
      ...(duration === undefined ? {} : { duration }),
    });
    const track = part.tracks[0];
    if (part.tracks.length !== 1 || track?.type !== "limb" || track.limb !== "rightArm")
      throw new Error("Redirect must move only the right arm");
    return {
      start: track.start,
      end: track.end,
      position: prepareReadPreparedVector(track.position),
    };
  }
  const at = phases.time("contact");
  const timed = redirect(0.2);
  TestValidator.predicate(
    "the redirect opens at the named instant from the held wrist and continues through the act",
    timed.start === at && timed.end === phases.end && vclose(timed.position(at), old),
  );
  const halfway = AutoMovieEngineVector3.add(
    old,
    AutoMovieEngineVector3.scale(step, 0.5),
  );
  TestValidator.predicate(
    "half the time gives half the displacement",
    vclose(timed.position(at + 0.1), halfway),
  );
  TestValidator.predicate(
    "the whole displacement is held after arrival",
    vclose(timed.position(at + 0.2), aim) && vclose(timed.position(at + 0.6), aim),
  );
  const naturalDuration = 1.875 * Math.hypot(step.x, step.y) / 0.55;
  const untimed = redirect();
  TestValidator.predicate("the unstated duration uses the daily reach speed",
    vclose(untimed.position(at + naturalDuration / 2), halfway) &&
      nclose(untimed.position(at + naturalDuration).x, aim.x));
}
