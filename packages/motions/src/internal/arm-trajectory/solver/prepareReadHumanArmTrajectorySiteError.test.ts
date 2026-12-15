import { nclose } from "@automovie/config";
import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionHumanArmGeometry,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { preparePlaceHumanArm } from "../../arm-placement/preparePlaceHumanArm";
import { armTrajectoryReading as fixture } from "../../test/motions/armTrajectoryReading";
import { humanFixtureBody } from "../../test/motions/humanFixtureBody";
import type { IContext } from "../human-arm-trajectory-model/IContext";
import type { ISite } from "../human-arm-trajectory-model/ISite";
import type { IHumanArmTrajectorySiteErrorReading } from "./IHumanArmTrajectorySiteErrorReading";
import { prepareReadHumanArmTrajectorySiteError } from "./prepareReadHumanArmTrajectorySiteError";

test("a carried site's difference columns move only the changed joints", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const arms: IAutoMovieMotionHumanArmGeometry.ISetup[] = [
    fixture.setup(body, "left"),
    fixture.setup(body, "right"),
  ];
  let clamps: number = 0;
  let tips: number = 0;
  const frames: IAutoMovieMotionHumanArmGeometry.IFrame[][] = arms.map(
    (setup, a): IAutoMovieMotionHumanArmGeometry.IFrame[] => {
      const frame: IAutoMovieMotionHumanArmGeometry.IFrame = fixture.frame(setup, a / 8, []);
      return [frame, {
        ...frame,
        get tip(): IAutoMovieVector3 {
          ++tips;
          return frame.tip;
        },
      }, frame];
    },
  );
  const context: IContext = fixture.context(
    arms.map((setup): IAutoMovieMotionHumanArmGeometry.ISetup => ({
      ...setup,
      clamp(joint) {
        ++clamps;
        return setup.clamp(joint);
      },
    })),
    frames,
    [0, 1, 2],
    false,
  );
  // Exclude setup's encoding of the neutral pose at both ends.
  clamps = 0;
  const site: ISite = {
    point: fixture.point(0),
    contact: fixture.point(1 / 16),
    disc: 0,
    on: { arm: 1, owner: "hand", point: fixture.point(-1 / 32) },
  };
  const read: ReturnType<ReturnType<typeof prepareReadHumanArmTrajectorySiteError>> =
    prepareReadHumanArmTrajectorySiteError(context, 0, (a, _k, f) => context.offset[a]! + f)(1, site);
  const place: ReturnType<ReturnType<typeof preparePlaceHumanArm>>[] = arms.map(
    (setup, a) => preparePlaceHumanArm(setup)(frames[a]![0]!),
  );
  const x: number[][][] = arms.map((setup) => [[], fixture.rest(setup), []]);
  for (const bend of [35, 84, 35]) {
    x[0]![1]![3] = bend;
    x[1]![1]![6] = bend / 4;
    const placed: IAutoMovieMotionHumanArmGeometry.IPlaced[][] = x.map(
      (arm, a) => {
        const pose: IAutoMovieMotionHumanArmGeometry.IPlaced = place[a]!(arm[1]!);
        return [pose, pose, pose];
      },
    );
    const error: IHumanArmTrajectorySiteErrorReading = read(placed, x);
    // Compare against a full forward pass on each perturbed pose, including
    // the other hand moving the target. The step is sco's DEFAULT_EPSILON.
    function gap(): IAutoMovieVector3 {
      const points: IAutoMovieVector3[] = place.map((resolve, a) => {
        const pose: IAutoMovieMotionHumanArmGeometry.IPlaced = resolve(x[a]![1]!);
        return AutoMovieCoreVector3.add(
          pose.wrist,
          AutoMovieCoreQuaternion.rotateVector(pose.hand, a === 0 ? site.contact : site.on!.point),
        );
      });
      return AutoMovieCoreVector3.scale(AutoMovieCoreVector3.subtract(points[0]!, points[1]!), 1000);
    }
    const base: IAutoMovieVector3 = gap();
    let column: number = 0;
    for (const [a, free] of context.free.entries())
      for (const d of free) {
        const q: number[] = x[a]![1]!;
        const original: number = q[d]!;
        q[d] = original + 1e-5;
        const moved: IAutoMovieVector3 = gap();
        q[d] = original;
        for (const [i, axis] of (["x", "y", "z"] as const).entries())
          assert.ok(nclose(error.offsetRows[i]![column]!, (moved[axis] - base[axis]) / 1e-5, 1e-9));
        ++column;
      }
  }
  // Each arm binds both distal rotations once per pose, then only one
  // clamp for each changed elbow or wrist coordinate.
  const perPose: number = context.free.reduce(
    (sum, free) => sum + 2 + free.filter((d) => d >= 3).length,
    0,
  );
  assert.deepEqual({ clamps, tips }, { clamps: 3 * perPose, tips: 0 });
});

test("carried tangent rows move the normal without placing the touched solid", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const arms = [fixture.setup(body, "left"), fixture.setup(body, "right")];
  const frames = arms.map((setup, a) => [fixture.frame(setup, a / 8, [], 1 / 32)]);
  const context: IContext = fixture.context(arms, frames, [0], true);
  const x: number[][][] = arms.map((setup) => [fixture.rest(setup)]);
  const placed = arms.map((setup, a) => [
    preparePlaceHumanArm(setup)(frames[a]![0]!)(x[a]![0]!),
  ]);
  const site: ISite = {
    point: fixture.point(0), contact: fixture.point(1 / 16), disc: 0,
    on: { arm: 1, owner: "hand", point: fixture.point(-1 / 32), normal: fixture.point(1) },
  };
  const prepare = prepareReadHumanArmTrajectorySiteError(context, 0, (a, _k, f) => context.offset[a]! + f);
  const expected = prepare(0, site)(placed, x);
  assert.equal(expected.offsetRows.length, 2);
  const collider = frames[1]![0]!.colliders[0]!;
  const pose = collider.pose;
  let reads: number = 0;
  collider.pose = {
    ...pose,
    get position(): IAutoMovieVector3 {
      ++reads;
      return pose.position;
    },
  };
  context.touched[0]![0] = 0;
  assert.deepEqual(prepare(0, site)(placed, x), expected);
  assert.equal(reads, 0);
});
