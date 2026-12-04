import {
  AutoMovieEngineHumanoidJointAxes,
  AutoMovieEngineHumanoidRestFrame,
  AutoMovieEngineKinematics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineSkeletonPose,
} from "@automovie/engine";
import {
  IAutoMovieAttachment,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
  type IAutoMovieResolvedBone,
} from "@automovie/interface";
import { assert } from "../../../../test/src/support/unit";

import { createSkeleton } from "../../../../test/src/features/internal/createSkeleton";
import { joint } from "../../../../test/src/features/internal/joint";
import { makePose } from "../../../../test/src/features/internal/makePose";
import { namedFacts } from "../../../../test/src/features/internal/namedFacts";
import { nclose } from "../../../../test/src/features/internal/nclose";
import { throwsError } from "../../../../test/src/features/internal/throwsError";
import { vclose } from "../../../../test/src/features/internal/vclose";

export function test_engine_kinematics_resolve_attachment(): void {
  const skeleton: IAutoMovieSkeleton = createSkeleton();
  const restPose: IAutoMoviePose = makePose([]);

  // 1. rest + identity offset → sits on the chest, scale carried
  const idOffset: IAutoMovieTransform = {
    translation: { x: 0, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 2, y: 2, z: 2 },
  };
  const att1: IAutoMovieAttachment = { parentBone: "chest", offset: idOffset };
  const attachAtChest = AutoMovieEngineSkeletonPose.prepareResolveAttachment(
    skeleton,
    att1,
  );
  const r1: IAutoMovieTransform = attachAtChest(restPose);
  assert.deepEqual(
    namedFacts([
    ["ncloseR1Translation", (): boolean => nclose(r1.translation.x, 0)],
    ["ncloseR1Translation2", (): boolean => nclose(r1.translation.y, 1.4)],
    ["ncloseR1Translation3", (): boolean => nclose(r1.translation.z, 0)],
]),
    {
    ncloseR1Translation: true,
    ncloseR1Translation2: true,
    ncloseR1Translation3: true,
},
    "child sits on chest world pos (0,1.4,0)",
  );
  assert.ok(nclose(r1.rotation.w, 1), "identity rotation at rest");
  assert.ok(nclose(r1.scale.x, 2), "offset scale passed through");
  r1.scale.x = 7;
  assert.ok(
    vclose(idOffset.scale, { x: 2, y: 2, z: 2 }, 0),
    "the returned scale is a copy, so changing it leaves the offset intact",
  );

  // 2. offset translation added in the (rest = world) frame
  const att2: IAutoMovieAttachment = {
    parentBone: "chest",
    offset: {
      translation: { x: 0, y: 0.05, z: 0.1 },
      rotation: { x: 0, y: 0, z: 0, w: 1 },
      scale: { x: 1, y: 1, z: 1 },
    },
  };
  const attachSeat = AutoMovieEngineSkeletonPose.prepareResolveAttachment(
    skeleton,
    att2,
  );
  const r2: IAutoMovieTransform = attachSeat(restPose);
  assert.deepEqual(
    namedFacts([
    ["ncloseR2Translation", (): boolean => nclose(r2.translation.y, 1.45)],
    ["ncloseR2Translation2", (): boolean => nclose(r2.translation.z, 0.1)],
]),
    { ncloseR2Translation: true, ncloseR2Translation2: true },
    "seat offset added to chest pos",
  );

  // 3. yaw the whole rig via the pose root: child inherits the bone's world
  //    rotation and the offset is carried into that frame
  const yaw: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 0,
    y: 1,
    z: 0,
  })(90);
  const yawed: IAutoMoviePose = makePose([], {
    translation: { x: 0, y: 0, z: 0 },
    rotation: yaw,
    scale: { x: 1, y: 1, z: 1 },
  });
  const r3: IAutoMovieTransform = attachSeat(yawed);

  // A +Y quarter-turn maps +Z to +X and leaves Y unchanged.
  assert.ok(
    nclose(r3.rotation.w, Math.cos((45 * Math.PI) / 180)),
    "child inherits chest world rotation (90° yaw, w≈cos45)",
  );
  assert.deepEqual(
    namedFacts([
    ["ncloseR3Translation", (): boolean => nclose(r3.translation.x, 0.1)],
    ["ncloseR3Translation2", (): boolean => nclose(r3.translation.y, 1.45)],
    ["ncloseR3Translation3", (): boolean => nclose(r3.translation.z, 0)],
]),
    {
    ncloseR3Translation: true,
    ncloseR3Translation2: true,
    ncloseR3Translation3: true,
},
    "offset translation carried into the rotated frame",
  );

  // 4. unknown bone → throws (the fixture skeleton has no rightFoot)
  assert.ok(
    throwsError((): IAutoMovieTransform => AutoMovieEngineSkeletonPose.prepareResolveAttachment(skeleton, {
    parentBone: "rightFoot",
    offset: idOffset,
})(restPose), 'parent bone "rightFoot" is not in the skeleton'),
    "attaching to a missing bone throws",
  );

  // a referenced bone the fixture DOES have, with a non-rest articulation, also
  // resolves (exercises the jointAxes-less articulation path through FK)
  const posed: IAutoMoviePose = makePose([joint("spine", { flexion: 20 })]);
  attachAtChest(posed);

  // 5. clinical parent pose through the numerical rest-frame table
  const raised: IAutoMoviePose = makePose([
    joint("leftUpperArm", { abduction: 180 }),
  ]);
  const hand: IAutoMovieAttachment = {
    parentBone: "leftHand",
    offset: idOffset,
  };
  const framed: IAutoMovieTransform =
    AutoMovieEngineSkeletonPose.prepareResolveAttachment(
      skeleton,
      hand,
      AutoMovieEngineHumanoidJointAxes,
      AutoMovieEngineHumanoidRestFrame,
    )(raised);
  const raw: IAutoMovieTransform =
    AutoMovieEngineSkeletonPose.prepareResolveAttachment(
      skeleton,
      hand,
      AutoMovieEngineHumanoidJointAxes,
    )(raised);
  const resolvedHand: IAutoMovieResolvedBone =
    AutoMovieEngineKinematics.prepareResolvePose(
      skeleton,
      AutoMovieEngineHumanoidJointAxes,
      AutoMovieEngineHumanoidRestFrame,
    )(raised).find((bone: IAutoMovieResolvedBone) => bone.bone === "leftHand")!;
  assert.ok(
    vclose(framed.translation, resolvedHand.worldPosition, 1e-9),
    "rest-framed attachment matches the numerical framed hand",
  );
  assert.ok(
    !vclose(framed.translation, raw.translation, 1e-3),
    "clinical attachment differs from raw rig-space FK",
  );
}
