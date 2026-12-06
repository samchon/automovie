import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineProjection,
} from "@automovie/engine";
import {
  AutoMovieHumanoidBone,
  IAutoMovieCamera,
  IAutoMovieClip,
  IAutoMovieDeliveryCrop,
  IAutoMoviePose,
  IAutoMoviePoseKeypoint,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";

const IDENTITY_Q: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };
/**
 * Project posed joints, scene-world bones and node-local bones through a lens.
 *
 * Scenarios:
 *
 * 1. Project centered hips and a one-metre head, including a crop boundary.
 * 2. Preserve unclamped high/side coordinates and mark behind/far joints outside.
 * 3. Omit a missing joint and intersect the default set with the actual two-bone
 *    rig.
 * 4. Apply raised node placement, square aspect and a moving camera clip.
 * 5. Project near and far endpoints and read depth through a right-half crop.
 * 6. Keep requested order and repeats, omitting absent slots across reads.
 *    Compare the default demand with an explicit empty one.
 * 7. Scale, rotate and translate a node-local hip. Reuse its placement through
 *    a second camera and revisit the first.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify crop and clip boundaries, sparse demands, staged placement and sampled cameras.
 * @evidence contracts/development/testing.md#behavioral-verification Calls direct resolution on a two-joint rig and supplies canonical bones to the public world and scene readers.
 * @evidence contracts/development/testing.md#independent-expectations A one-metre head at five metres projects one fifth of the inverse half-field tangent above the hip in NDC. A square 90-degree lens divides transverse position by depth and the half crop doubles horizontal distance from its left edge. Scaling, turning and translating (0.5, 0, -2) in the scene fixture gives (1, 0, -2).
 */
export function test_engine_film_pose_keypoints(): void {
  verifyDirectProjection();
  verifyWorldProjection();
  verifySceneProjection();
}

function t3(x: number, y: number, z: number): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: IDENTITY_Q,
    scale: { x: 1, y: 1, z: 1 },
  };
}

/** Hips at the rig origin, head at `headRest` above it. */
function skeleton(headRest: IAutoMovieTransform): IAutoMovieSkeleton {
  return {
    id: "sk",
    bones: [
      { bone: "hips", parent: null, rest: t3(0, 0, 0), constraint: null },
      { bone: "head", parent: "hips", rest: headRest, constraint: null },
    ],
  };
}

/** An articulation-free pose whose rig root sits at (x, y, z). */
function poseAt(x: number, y: number, z: number): IAutoMoviePose {
  return {
    skeleton: "sk",
    root: t3(x, y, z),
    joints: [],
  };
}

function camera(over: Partial<IAutoMovieCamera> = {}): IAutoMovieCamera {
  return {
    id: "cam",
    transform: t3(0, 0, 0),
    fovY: 60,
    near: 0.1,
    far: 100,
    ...over,
    depthPrecision: over.depthPrecision ?? {
      minimumDepthBits: 24,
      maximumStepMeters: 100,
    },
  };
}

function keypoints(props: {
  pose: IAutoMoviePose;
  headRest?: IAutoMovieTransform;
  node?: IAutoMovieTransform;
  camera?: IAutoMovieCamera;
  joints?: readonly AutoMovieHumanoidBone[];
  aspect?: number;
  crop?: IAutoMovieDeliveryCrop;
  cameraMotion?: IAutoMovieClip | null;
  time?: number;
}): IAutoMoviePoseKeypoint[] {
  return AutoMovieEngineProjection.resolvePoseKeypoints({
    pose: props.pose,
    skeleton: skeleton(props.headRest ?? t3(0, 1, 0)),
    node: { transform: props.node ?? t3(0, 0, 0) },
    camera: props.camera ?? camera(),
    joints: props.joints ?? ["hips", "head"],
    aspect: props.aspect,
    crop: props.crop,
    cameraMotion: props.cameraMotion,
    time: props.time,
  });
}

function of(
  ks: IAutoMoviePoseKeypoint[],
  bone: string,
): IAutoMoviePoseKeypoint {
  return ks.find((k: IAutoMoviePoseKeypoint): boolean => k.bone === bone)!;
}

function verifyDirectProjection(): void {
  // 1. basic projection.
  const centered: IAutoMoviePoseKeypoint[] = keypoints({
    pose: poseAt(0, 0, -5),
  });
  TestValidator.equals("hips + head keypoints", centered.length, 2);
  const hips: IAutoMoviePoseKeypoint = of(centered, "hips");
  const head: IAutoMoviePoseKeypoint = of(centered, "head");
  TestValidator.predicate(
    "hips project to frame center, in frame",
    nclose(hips.x, 0.5) && nclose(hips.y, 0.5) && hips.inFrame,
  );
  TestValidator.predicate(
    "the head 1 m up projects above center, in frame",
    nclose(head.x, 0.5) &&
      nclose(head.y, (1 - 1 / (5 * Math.tan(Math.PI / 6))) / 2, 1e-6) &&
      head.inFrame,
  );
  const croppedHips: IAutoMoviePoseKeypoint = of(
    keypoints({
      pose: poseAt(0, 0, -5),
      crop: { left: 0.5, top: 0, right: 1, bottom: 1 },
    }),
    "hips",
  );
  TestValidator.predicate(
    "a keypoint on the crop boundary maps to the output edge and stays in frame",
    nclose(croppedHips.x, 0) &&
      nclose(croppedHips.y, 0.5) &&
      croppedHips.inFrame,
  );

  // 2. out-of-frame joints project honestly (unclamped) with inFrame false.
  const high: IAutoMoviePoseKeypoint = of(
    keypoints({ pose: poseAt(0, 0, -5), headRest: t3(0, 20, 0) }),
    "head",
  );
  TestValidator.predicate(
    "a joint high above the frame is out, not clamped",
    high.inFrame === false && high.y < 0,
  );
  TestValidator.equals(
    "a joint behind the camera is out",
    of(keypoints({ pose: poseAt(0, 0, 5) }), "hips").inFrame,
    false,
  );
  TestValidator.equals(
    "a joint past the far plane is out",
    of(keypoints({ pose: poseAt(0, 0, -200) }), "hips").inFrame,
    false,
  );
  const beside: IAutoMoviePoseKeypoint = of(
    keypoints({ pose: poseAt(20, 0, -5) }),
    "hips",
  );
  TestValidator.predicate(
    "a joint beside the frame is out, not clamped",
    beside.inFrame === false && beside.x > 1,
  );

  // 3. missing bone + default joint set.
  TestValidator.equals(
    "a bone the rig lacks yields no keypoint",
    keypoints({ pose: poseAt(0, 0, -5), joints: ["hips", "leftHand"] }).length,
    1,
  );
  TestValidator.equals(
    "the default joint set emits only the rig's bones",
    AutoMovieEngineProjection.resolvePoseKeypoints({
      pose: poseAt(0, 0, -5),
      skeleton: skeleton(t3(0, 1, 0)),
      node: { transform: t3(0, 0, 0) },
      camera: camera(),
    }).length,
    2,
  );

  // 4. node placement, aspect, and a sampled camera move.
  const raised: IAutoMoviePoseKeypoint = of(
    keypoints({ pose: poseAt(0, 0, -5), node: t3(0, 3, 0) }),
    "hips",
  );
  TestValidator.equals(
    "the staged node lifts the actor out of frame",
    raised.inFrame,
    false,
  );
  TestValidator.equals(
    "a square aspect narrows the horizontal frame",
    of(keypoints({ pose: poseAt(4, 0, -5), aspect: 1 }), "hips").inFrame,
    false,
  );
  const moved: IAutoMoviePoseKeypoint = of(
    keypoints({
      pose: poseAt(0, 0, -5),
      aspect: 1,
      cameraMotion: {
        id: "m",
        name: null,
        duration: 1,
        loop: "none",
        tracks: [
          {
            channel: { kind: "node", node: "cam", path: "translation" },
            times: [0, 1],
            values: [0, 0, 0, 2, 0, 0],
            interpolation: "linear",
          },
        ],
      },
      time: 0.5,
    }),
    "hips",
  );
  TestValidator.predicate(
    "the lens moves one metre right at half a shot second",
    nclose(moved.x, (1 - 1 / (5 * Math.tan(Math.PI / 6))) / 2, 1e-6) &&
      nclose(moved.y, 0.5, 1e-6) &&
      moved.inFrame,
  );
}

/** Assign synthetic bone positions to canonical slots. */
function bonesAt(
  hips: IAutoMovieVector3,
  head?: IAutoMovieVector3,
): IAutoMovieResolvedBones {
  const bones: (IAutoMovieResolvedBone | undefined)[] = [];
  bones[AutoMovieEngineBoneIndex.hips] = {
    bone: "hips",
    localRotation: IDENTITY_Q,
    worldPosition: hips,
    worldRotation: IDENTITY_Q,
  };
  if (head !== undefined)
    bones[AutoMovieEngineBoneIndex.head] = {
      bone: "head",
      localRotation: IDENTITY_Q,
      worldPosition: head,
      worldRotation: IDENTITY_Q,
    };
  return bones;
}

function verifyWorldProjection(): void {
  const lens: AutoMovieEngineProjection.IPoseKeypointCamera =
    AutoMovieEngineProjection.preparePoseKeypointCamera({
      camera: camera({ fovY: 90, near: 2, far: 4 }),
      aspect: 1,
      crop: { left: 0.5, top: 0, right: 1, bottom: 1 },
    })({ position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_Q });
  const bones: IAutoMovieResolvedBones = bonesAt(
    { x: 1, y: 0, z: -2 },
    { x: 3, y: 1, z: -4 },
  );
  const defaults = AutoMovieEngineProjection.preparePoseKeypoints({});
  TestValidator.equals(
    "default order skips absent slots",
    defaults(bones, lens).map((point) => point.bone),
    ["hips", "head"],
  );
  const project = AutoMovieEngineProjection.preparePoseKeypoints({
    joints: ["leftHand", "head", "hips", "head", "leftHand"],
  });
  const points: IAutoMoviePoseKeypoint[] = project(bones, lens);
  TestValidator.equals(
    "request order retains duplicate present joints",
    points.map((point) => point.bone),
    ["head", "hips", "head"],
  );
  for (const point of [points[0]!, points[2]!])
    TestValidator.predicate(
      "the far endpoint has delivery coordinates (0.75, 0.375)",
      nclose(point.x, 0.75, 1e-12) &&
        nclose(point.y, 0.375, 1e-12) &&
        point.inFrame,
    );
  TestValidator.predicate(
    "the near endpoint maps to the center of the right-half crop",
    nclose(points[1]!.x, 0.5, 1e-12) &&
      nclose(points[1]!.y, 0.5, 1e-12) &&
      points[1]!.inFrame,
  );
  TestValidator.predicate(
    "duplicate keypoints are distinct records",
    points[0] !== points[2],
  );
  TestValidator.predicate(
    "the same camera reads uncropped depth in metres",
    nclose(lens.depth({ x: 3, y: 1, z: -4 }), 4, 1e-12),
  );
  TestValidator.equals(
    "a later sparse sample omits both occurrences of the absent head",
    project(bonesAt({ x: 1, y: 0, z: -2 }), lens).map((point) => point.bone),
    ["hips"],
  );
  const outside: IAutoMoviePoseKeypoint[] = defaults(
    bonesAt({ x: 0, y: 0, z: -1.99 }, { x: 0, y: 0, z: -4.01 }),
    lens,
  );
  TestValidator.equals(
    "both clipped points are outside",
    outside.map((point) => point.inFrame),
    [false, false],
  );
  TestValidator.equals(
    "an explicit empty selection emits no points",
    AutoMovieEngineProjection.preparePoseKeypoints({ joints: [] })(bones, lens),
    [],
  );
}

function verifySceneProjection(): void {
  const bind = AutoMovieEngineProjection.preparePoseKeypointCamera({
    camera: camera({ fovY: 90 }),
    aspect: 1,
  });
  const origin: AutoMovieEngineProjection.IPoseKeypointCamera = bind({
    position: { x: 0, y: 0, z: 0 },
    rotation: IDENTITY_Q,
  });
  const shifted: AutoMovieEngineProjection.IPoseKeypointCamera = bind({
    position: { x: 1, y: 0, z: 0 },
    rotation: IDENTITY_Q,
  });
  const project = AutoMovieEngineProjection.prepareScenePoseKeypoints(
    { joints: ["hips"] },
    {
      translation: { x: 1, y: -1, z: 0 },
      rotation: { x: 0, y: 0, z: Math.SQRT1_2, w: Math.SQRT1_2 },
      scale: { x: 2, y: 3, z: 1 },
    },
  );
  const bones: IAutoMovieResolvedBones = bonesAt({ x: 0.5, y: 0, z: -2 });
  for (const [lens, x] of [
    [origin, 0.75],
    [shifted, 0.5],
    [origin, 0.75],
  ] as const) {
    const [point] = project(bones, lens);
    TestValidator.predicate(
      "the staged point projects once through each supplied lens",
      point !== undefined &&
        nclose(point.x, x, 1e-12) &&
        nclose(point.y, 0.5, 1e-12) &&
        point.inFrame,
    );
  }
}
