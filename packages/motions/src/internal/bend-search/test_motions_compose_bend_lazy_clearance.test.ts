import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieMotionHumanBend } from "@automovie/motions";
import { assert } from "../../../../../test/src/support/unit";

import { humanFixtureBody } from "../../../../../test/src/features/internal/fixtures/humanFixtureBody";
import { nclose } from "../../../../../test/src/features/internal/nclose";
import { vclose } from "../../../../../test/src/features/internal/vclose";

export async function test_motions_compose_bend_lazy_clearance(): Promise<void> {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  const shoulder: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.leftUpperArm]!;
  const middle: IAutoMovieVector3 =
    body.rest[AutoMovieEngineBoneIndex.leftLowerArm]!;
  const wrist: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.leftHand]!;
  const upper: number = AutoMovieEngineVector3.distance(shoulder, middle);
  const forearm: number = AutoMovieEngineVector3.distance(middle, wrist);
  const posture: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw: 0,
    pitch: 0,
    roll: 0,
    joints: {},
    limbs: {},
  };
  const first: IAutoMovieVector3 = {
    x: shoulder.x + 0.2,
    y: shoulder.y - 0.3,
    z: shoulder.z + 0.25,
  };
  const second: IAutoMovieVector3 = { ...first, z: first.z + 0.001 };
  const beyond: IAutoMovieVector3 = {
    ...shoulder,
    x: shoulder.x + upper + forearm + 0.001,
  };

  let trunkReads: number = 0;
  let modelReads: number = 0;
  const counted: IAutoMovieMotionHumanBody = {
    ...body,
    get tangle(): IAutoMovieMotionHumanBody["tangle"] {
      ++modelReads;
      return body.tangle;
    },
    poseResolution: {
      ...body.poseResolution,
      resolveMap(pose: IAutoMoviePose): IAutoMovieResolvedBones {
        ++trunkReads;
        return body.poseResolution.resolveMap(pose);
      },
    },
  };
  const solve = AutoMovieMotionHumanBend.prepareSolveAt({
    body: counted,
    side: "left",
    fallback: "hang",
  })({ posture });
  const preparedModelReads: number = modelReads;
  assert.deepEqual(trunkReads, 1, "binding places the trunk once");
  assert.ok(preparedModelReads > 0, "preparation reads the model");
  const points: readonly IAutoMovieVector3[] = [first, second, beyond];
  const elbows: readonly IAutoMovieVector3[] = points.map(
    (point: IAutoMovieVector3): IAutoMovieVector3 => solve({ point }),
  );
  assert.ok(
    [first, second].every((point: IAutoMovieVector3, i: number): boolean => nclose(AutoMovieEngineVector3.distance(shoulder, elbows[i]!), upper, 1e-6) &&
    nclose(AutoMovieEngineVector3.distance(elbows[i]!, point), forearm, 1e-6)),
    "each admitted elbow lies on its own wrist circle",
  );
  assert.ok(
    vclose(elbows[2]!, AutoMovieMotionHumanBend.prepareHang(body, "left")(posture), 1e-9),
    "the wrist beyond extension takes the hanging preset",
  );
  const copies: readonly IAutoMovieVector3[] = elbows.map(
    (point: IAutoMovieVector3): IAutoMovieVector3 => ({ ...point }),
  );
  elbows[0]!.x += 1;
  elbows[2]!.x += 1;
  assert.ok(
    vclose(solve({ point: beyond }), copies[2]!, 1e-9) &&
    vclose(solve({ point: first }), copies[0]!, 1e-9),
    "revisiting a wrist and its fallback returns their original values",
  );
  assert.deepEqual(trunkReads, 1, "wrist reads reuse the trunk placement");
  assert.deepEqual(modelReads, preparedModelReads, "no rebuilding clearance per wrist");
}
