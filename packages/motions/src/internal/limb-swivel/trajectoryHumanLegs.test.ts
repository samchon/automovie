import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieJointPose,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import type { TrajectoryHumanLegsSeeded } from "../rider-placement/mount-transfers/TrajectoryHumanLegsSeeded";
import { motionActionContext } from "../test/motions/motionActionContext";
import { prepareStandPosture } from "../locomotion/prepareStandPosture";
import type { ITrajectoryHumanLegsProps } from "./ITrajectoryHumanLegsProps";
import { trajectoryHumanLegs } from "./trajectoryHumanLegs";

describe("trajectoryHumanLegs", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const context = motionActionContext(body, {});
  const stand = prepareStandPosture(body)({ x: 0, y: 0, z: 0 }, 0);

  test("settlement reads the live supports and only refits changed leg inputs", () => {
    let projections: number = 0;
    const counted: IAutoMovieMotionHumanBody = {
      ...body,
      projection: Object.assign(
        (pose: IAutoMoviePose): IAutoMoviePose => body.projection(pose),
        {
          joints: body.projection.joints,
          values(...args: Parameters<typeof body.projection.values>): IAutoMovieJointPose {
            ++projections;
            return body.projection.values(...args);
          },
        },
      ),
    };
    let reads: number = 0;
    let drop: number = 0.04;
    const props: ITrajectoryHumanLegsProps = {
      body: counted,
      posture(t: number): IAutoMovieMotionHumanPosture {
        ++reads;
        return {
          ...stand,
          root: { ...stand.root, y: stand.root.y - drop * t },
          joints: { ...stand.joints, spine: [0, 0, 0] },
        };
      },
      span: { start: 0, end: 0.25 },
      entry: context.entry.pose,
      legFits: [],
    };
    const initial: TrajectoryHumanLegsSeeded = requireMotionValue(trajectoryHumanLegs(props));
    assert.ok(projections > 0);
    projections = reads = 0;
    const settled: TrajectoryHumanLegsSeeded = requireMotionValue(trajectoryHumanLegs(props));
    assert.ok(reads > 0);
    assert.equal(projections, 0);
    assert.deepEqual(settled(stand, 0.125), initial(stand, 0.125));
    drop = 0.12;
    const changed: TrajectoryHumanLegsSeeded = requireMotionValue(trajectoryHumanLegs(props));
    assert.ok(projections > 0);
    const { legFits: _placed, ...fresh } = props;
    const independent: TrajectoryHumanLegsSeeded = requireMotionValue(trajectoryHumanLegs(fresh));
    for (const t of [0.25, 0, 0.125, 0.25])
      assert.deepEqual(changed(stand, t), independent(stand, t));
  });

  test("stamps order-independent leg swivel seeds onto leg goals and preserves postures without leg goals", () => {
    const postureAt = (t: number): IAutoMovieMotionHumanPosture => ({
      ...stand,
      root: { ...stand.root, y: stand.root.y - 0.08 * Math.sin(Math.PI * t) },
    });
    const stamp: TrajectoryHumanLegsSeeded = requireMotionValue(trajectoryHumanLegs({
      body,
      posture: postureAt,
      span: { start: 0, end: 0.5 },
      entry: context.entry.pose,
    }));

    const times: readonly number[] = [0, 0.25, 0.5];
    const forward = times.map((t) => stamp(postureAt(t), t));
    for (const posed of forward) {
      assert.ok(posed.limbs.leftLeg?.seed !== undefined);
      assert.ok(posed.limbs.rightLeg?.seed !== undefined);
    }
    const reversed = [...times].reverse().map((t) => stamp(postureAt(t), t)).reverse();
    assert.deepEqual(reversed, forward);

    const legless: IAutoMovieMotionHumanPosture = { ...stand, limbs: {} };
    assert.equal(stamp(legless, 0.25), legless);
  });
});
