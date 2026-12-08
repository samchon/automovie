import { nclose, throwsError } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import {
  AutoMovieHumanoidBone,
  IAutoMovieCamera,
  IAutoMovieClip,
  IAutoMovieDeliveryCrop,
  type IAutoMovieDeliveryCropNdc,
  IAutoMoviePose,
  IAutoMoviePoseKeypoint,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  type IAutoMovieResolvedCamera,
  IAutoMovieSkeleton,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineBoneIndex, AutoMovieEngineProjection } from "../index";
import { namedFacts } from "../internal/test/archetypes/namedFacts";
import {
  perspectiveSphereLens,
} from "../internal/test/engine/perspectiveSphereLens";
import { test12ValuesClose } from "../internal/test/engine/test12ValuesClose";

test("maps a top-left delivery crop to normalized device coordinates", (): void => {
  const whole: IAutoMovieDeliveryCropNdc = {
    left: -1,
    right: 1,
    top: 1,
    bottom: -1,
    width: 1,
    height: 1,
    whole: true,
  };
  assert.deepEqual(
    [
      AutoMovieEngineProjection.deliveryCropNdc(undefined),
      AutoMovieEngineProjection.deliveryCropNdc({
        left: 0.25,
        top: 0.125,
        right: 0.75,
        bottom: 0.875,
      }),
    ],
    [
      whole,
      {
        left: -0.5,
        right: 0.5,
        top: 0.75,
        bottom: -0.75,
        width: 0.5,
        height: 0.75,
        whole: false,
      },
    ],
    "each crop in device coordinates",
  );
  assert.equal(
    throwsError(
      () =>
        AutoMovieEngineProjection.deliveryCropNdc({
          left: 0.75,
          top: 0,
          right: 0.25,
          bottom: 1,
        }),
      "ordered",
    ),
    true,
    "an unordered crop is refused",
  );
});

const CAMERA: IAutoMovieResolvedCamera = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

const RIGHT_HALF: IAutoMovieDeliveryCrop = {
  left: 0.5,
  top: 0,
  right: 1,
  bottom: 1,
};

function segment(x: number, crop: IAutoMovieDeliveryCrop | undefined): boolean {
  return AutoMovieEngineProjection.intersectsPerspectiveFrustumSegment({
    camera: CAMERA,
    from: { x, y: 0, z: -2 },
    to: { x, y: 0.5, z: -2 },
    near: 1,
    far: 10,
    halfY: 1,
    aspect: 1,
    crop,
  });
}

function verticalSegment(
  y: number,
  crop: IAutoMovieDeliveryCrop | undefined,
): boolean {
  return AutoMovieEngineProjection.intersectsPerspectiveFrustumSegment({
    camera: CAMERA,
    from: { x: 0, y, z: -2 },
    to: { x: 0.5, y, z: -2 },
    near: 1,
    far: 10,
    halfY: 1,
    aspect: 1,
    crop,
  });
}

function visible(
  center: { x: number; y: number; z: number },
  radius: number,
): boolean {
  return AutoMovieEngineProjection.intersectsPerspectiveFrustumSphere({
    ...perspectiveSphereLens,
    center,
    radius,
  });
}

const IDENTITY_Q: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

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
  assert.equal(centered.length, 2, "hips + head keypoints");
  const hips: IAutoMoviePoseKeypoint = of(centered, "hips");
  const head: IAutoMoviePoseKeypoint = of(centered, "head");
  assert.ok(nclose(hips.x, 0.5) && nclose(hips.y, 0.5) && hips.inFrame, "hips project to frame center, in frame");
  assert.ok(nclose(head.x, 0.5) &&
      nclose(head.y, (1 - 1 / (5 * Math.tan(Math.PI / 6))) / 2, 1e-6) &&
      head.inFrame, "the head 1 m up projects above center, in frame");
  const croppedHips: IAutoMoviePoseKeypoint = of(
    keypoints({
      pose: poseAt(0, 0, -5),
      crop: { left: 0.5, top: 0, right: 1, bottom: 1 },
    }),
    "hips",
  );
  assert.ok(nclose(croppedHips.x, 0) &&
      nclose(croppedHips.y, 0.5) &&
      croppedHips.inFrame, "a keypoint on the crop boundary maps to the output edge and stays in frame");

  // 2. out-of-frame joints project honestly (unclamped) with inFrame false.
  const high: IAutoMoviePoseKeypoint = of(
    keypoints({ pose: poseAt(0, 0, -5), headRest: t3(0, 20, 0) }),
    "head",
  );
  assert.ok(high.inFrame === false && high.y < 0, "a joint high above the frame is out, not clamped");
  assert.equal(of(keypoints({ pose: poseAt(0, 0, 5) }), "hips").inFrame, false, "a joint behind the camera is out");
  assert.equal(of(keypoints({ pose: poseAt(0, 0, -200) }), "hips").inFrame, false, "a joint past the far plane is out");
  const beside: IAutoMoviePoseKeypoint = of(
    keypoints({ pose: poseAt(20, 0, -5) }),
    "hips",
  );
  assert.ok(beside.inFrame === false && beside.x > 1, "a joint beside the frame is out, not clamped");

  // 3. missing bone + default joint set.
  assert.equal(keypoints({ pose: poseAt(0, 0, -5), joints: ["hips", "leftHand"] }).length, 1, "a bone the rig lacks yields no keypoint");
  assert.equal(AutoMovieEngineProjection.resolvePoseKeypoints({
      pose: poseAt(0, 0, -5),
      skeleton: skeleton(t3(0, 1, 0)),
      node: { transform: t3(0, 0, 0) },
      camera: camera(),
    }).length, 2, "the default joint set emits only the rig's bones");

  // 4. node placement, aspect, and a sampled camera move.
  const raised: IAutoMoviePoseKeypoint = of(
    keypoints({ pose: poseAt(0, 0, -5), node: t3(0, 3, 0) }),
    "hips",
  );
  assert.equal(raised.inFrame, false, "the staged node lifts the actor out of frame");
  assert.equal(of(keypoints({ pose: poseAt(4, 0, -5), aspect: 1 }), "hips").inFrame, false, "a square aspect narrows the horizontal frame");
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
  assert.ok(nclose(moved.x, (1 - 1 / (5 * Math.tan(Math.PI / 6))) / 2, 1e-6) &&
      nclose(moved.y, 0.5, 1e-6) &&
      moved.inFrame, "the lens moves one metre right at half a shot second");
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
  assert.deepEqual(defaults(bones, lens).map((point) => point.bone), ["hips", "head"], "default order skips absent slots");
  const project = AutoMovieEngineProjection.preparePoseKeypoints({
    joints: ["leftHand", "head", "hips", "head", "leftHand"],
  });
  const points: IAutoMoviePoseKeypoint[] = project(bones, lens);
  assert.deepEqual(points.map((point) => point.bone), ["head", "hips", "head"], "request order retains duplicate present joints");
  for (const point of [points[0]!, points[2]!])
    assert.ok(nclose(point.x, 0.75, 1e-12) &&
        nclose(point.y, 0.375, 1e-12) &&
        point.inFrame, "the far endpoint has delivery coordinates (0.75, 0.375)");
  assert.ok(nclose(points[1]!.x, 0.5, 1e-12) &&
      nclose(points[1]!.y, 0.5, 1e-12) &&
      points[1]!.inFrame, "the near endpoint maps to the center of the right-half crop");
  assert.ok(points[0] !== points[2], "duplicate keypoints are distinct records");
  assert.ok(nclose(lens.depth({ x: 3, y: 1, z: -4 }), 4, 1e-12), "the same camera reads uncropped depth in metres");
  assert.deepEqual(project(bonesAt({ x: 1, y: 0, z: -2 }), lens).map((point) => point.bone), ["hips"], "a later sparse sample omits both occurrences of the absent head");
  const outside: IAutoMoviePoseKeypoint[] = defaults(
    bonesAt({ x: 0, y: 0, z: -1.99 }, { x: 0, y: 0, z: -4.01 }),
    lens,
  );
  assert.deepEqual(outside.map((point) => point.inFrame), [false, false], "both clipped points are outside");
  assert.deepEqual(AutoMovieEngineProjection.preparePoseKeypoints({ joints: [] })(bones, lens), [], "an explicit empty selection emits no points");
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
    assert.ok(point !== undefined &&
        nclose(point.x, x, 1e-12) &&
        nclose(point.y, 0.5, 1e-12) &&
        point.inFrame, "the staged point projects once through each supplied lens");
  }
}

describe("AutoMovieEngineProjection.resolveAutoMovieDeliveryCrop", (): void => {
  /**
   * Delivery crop is one validated gate across point and bounded projection.
   *
   * Scenarios:
   *
   * 1. Omitted and explicit whole crops leave projection unchanged.
   * 2. A resolved crop owns its copied edges and remaps its window to output NDC.
   * 3. The right half includes both horizontal edges and excludes either outside
   *    neighbour while the whole gate still accepts the crop-only negative.
   * 4. A bottom-half crop respects top-origin vertical edges and their negatives.
   * 5. Boxes and zero-radius spheres share the off-axis crop boundary.
   * 6. Four out-of-range, empty, or reversed crops throw.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios cover the whole-gate default, detached crop edges, remapped coordinates, adjacent frustum boundaries and refused crop definitions.
   * @evidence contracts/development/testing.md#behavioral-verification The test resolves crops and projects points, boxes and spheres through public camera methods. It checks full and cropped twins, both horizontal edges, top-origin vertical behavior and illegal windows.
   * @evidence contracts/development/testing.md#independent-expectations The normalized right half includes both declared horizontal edges and excludes the neighboring positions beyond them. Remapping its interval to output NDC follows an affine map. A zero-radius sphere and degenerate box at the same authored location share the crop boundary.
   */
  test("delivery crop is one validated gate across point and bounded projection", (): void => {
    const whole: ReturnType<
      typeof AutoMovieEngineProjection.resolveAutoMovieDeliveryCrop
    > = AutoMovieEngineProjection.resolveAutoMovieDeliveryCrop(undefined);
    const explicitWhole: IAutoMovieDeliveryCrop = {
      left: 0,
      top: 0,
      right: 1,
      bottom: 1,
    };
    const uncropped: ReturnType<typeof AutoMovieEngineProjection.projectToNdc> =
      AutoMovieEngineProjection.projectToNdc(
        CAMERA,
        { x: 0.5, y: 0.25, z: -1 },
        1,
        1,
      );
    const explicit: ReturnType<typeof AutoMovieEngineProjection.projectToNdc> =
      AutoMovieEngineProjection.projectToNdc(
        CAMERA,
        { x: 0.5, y: 0.25, z: -1 },
        1,
        1,
        explicitWhole,
      );
    assert.ok(test12ValuesClose(
        { whole, explicit, uncropped },
        { whole: explicitWhole, explicit: uncropped, uncropped },
      ), "omitted and explicit whole crops are exact no-ops");

    const source: IAutoMovieDeliveryCrop = {
      left: 0.25,
      top: 0.25,
      right: 0.75,
      bottom: 0.75,
    };
    const resolved: ReturnType<
      typeof AutoMovieEngineProjection.resolveAutoMovieDeliveryCrop
    > = AutoMovieEngineProjection.resolveAutoMovieDeliveryCrop(source);
    source.left = 0;
    assert.ok(test12ValuesClose(
        {
          resolved,
          projected: AutoMovieEngineProjection.projectToNdc(
            CAMERA,
            { x: 0.5, y: 0.25, z: -1 },
            1,
            1,
            resolved,
          ),
        },
        {
          resolved: { left: 0.25, top: 0.25, right: 0.75, bottom: 0.75 },
          projected: { ndcX: 1, ndcY: 0.5, depth: 1 },
        },
      ), "a crop resolves by value and maps its window onto the complete output");

    assert.deepEqual(namedFacts([
        ["leftEdge", (): boolean => segment(0, RIGHT_HALF)],
        ["rightEdge", (): boolean => segment(2, RIGHT_HALF)],
        ["leftOutside", (): boolean => segment(-0.001, RIGHT_HALF) === false],
        ["rightOutside", (): boolean => segment(2.001, RIGHT_HALF) === false],
        [
          "cropOnlyRejection",
          (): boolean =>
            segment(-0.001, undefined) && !segment(-0.001, RIGHT_HALF),
        ],
        [
          "wholeParity",
          (): boolean => segment(-1, undefined) === segment(-1, explicitWhole),
        ],
      ]), {
        leftEdge: true,
        rightEdge: true,
        leftOutside: true,
        rightOutside: true,
        cropOnlyRejection: true,
        wholeParity: true,
      }, "closed crop edges include exact contact and reject either outside side");

    const BOTTOM_HALF: IAutoMovieDeliveryCrop = {
      left: 0,
      top: 0.5,
      right: 1,
      bottom: 1,
    };
    assert.deepEqual(namedFacts([
        ["topEdge", (): boolean => verticalSegment(0, BOTTOM_HALF)],
        ["bottomEdge", (): boolean => verticalSegment(-2, BOTTOM_HALF)],
        ["topOutside", (): boolean => !verticalSegment(0.001, BOTTOM_HALF)],
        ["bottomOutside", (): boolean => !verticalSegment(-2.001, BOTTOM_HALF)],
      ]), { topEdge: true, bottomEdge: true, topOutside: true, bottomOutside: true }, "top-origin vertical crop includes both exact edges and rejects outside");

    assert.deepEqual(namedFacts([
        [
          "boxAtCropEdge",
          (): boolean =>
            AutoMovieEngineProjection.intersectsPerspectiveFrustumBox({
              camera: CAMERA,
              min: { x: 0, y: -0.1, z: -2.1 },
              max: { x: 0.1, y: 0.1, z: -1.9 },
              near: 1,
              far: 10,
              halfY: 1,
              aspect: 1,
              crop: RIGHT_HALF,
            }),
        ],
        [
          "boxOutsideCrop",
          (): boolean =>
            AutoMovieEngineProjection.intersectsPerspectiveFrustumBox({
              camera: CAMERA,
              min: { x: -0.2, y: -0.1, z: -2.1 },
              max: { x: -0.1, y: 0.1, z: -1.9 },
              near: 1,
              far: 10,
              halfY: 1,
              aspect: 1,
              crop: RIGHT_HALF,
            }) === false,
        ],
        [
          "sphereAtCropEdge",
          (): boolean =>
            AutoMovieEngineProjection.intersectsPerspectiveFrustumSphere({
              camera: CAMERA,
              center: { x: 0, y: 0, z: -2 },
              radius: 0,
              near: 1,
              far: 10,
              halfY: 1,
              aspect: 1,
              crop: RIGHT_HALF,
            }),
        ],
        [
          "sphereOutsideCrop",
          (): boolean =>
            AutoMovieEngineProjection.intersectsPerspectiveFrustumSphere({
              camera: CAMERA,
              center: { x: -0.001, y: 0, z: -2 },
              radius: 0,
              near: 1,
              far: 10,
              halfY: 1,
              aspect: 1,
              crop: RIGHT_HALF,
            }) === false,
        ],
      ]), {
        boxAtCropEdge: true,
        boxOutsideCrop: true,
        sphereAtCropEdge: true,
        sphereOutsideCrop: true,
      }, "box and sphere acceptance use the same off-axis delivery gate");

    const invalid: IAutoMovieDeliveryCrop[] = [
      { left: -0.1, top: 0, right: 1, bottom: 1 },
      { left: 0, top: 0, right: 1.1, bottom: 1 },
      { left: 0.5, top: 0, right: 0.5, bottom: 1 },
      { left: 0, top: 0.75, right: 1, bottom: 0.25 },
    ];
    assert.ok(invalid.every((crop: IAutoMovieDeliveryCrop): boolean =>
        throwsError(
          (): ReturnType<
            typeof AutoMovieEngineProjection.resolveAutoMovieDeliveryCrop
          > => AutoMovieEngineProjection.resolveAutoMovieDeliveryCrop(crop),
        ),
      ), "invalid and out-of-raster crop regions fail closed");
  });
});

describe("AutoMovieEngineProjection.intersectsPerspectiveFrustumSphere", (): void => {
  /**
   * Perspective sphere visibility uses normalized frustum-plane distances.
   *
   * Scenarios:
   *
   * 1. An interior point remains visible.
   * 2. Horizontal and vertical tangent spheres intersect exactly, while a center
   *    beyond the plane-normalized radius is rejected.
   * 3. Near/far tangent spheres intersect and separated spheres do not.
   * 4. Camera translation/rotation resolves the same local-space result.
   * 5. A negative radius fails closed.
   *
   * @evidence contracts/development/common.md#meaningful-documentation The scenarios name horizontal, vertical and depth tangent and separated spheres, world-to-camera motion and invalid-radius refusal.
   * @evidence contracts/development/testing.md#behavioral-verification The test calls the perspective sphere intersection method at explicit centers and radii, then repeats a matched case under camera transform and probes invalid sizes.
   * @evidence contracts/development/testing.md#independent-expectations The tangent positions come from signed distance along the unit frustum plane normals, so enlarging the center distance past radius must lose intersection. The near and far walls admit a tangent radius and the camera-local position survives the rigid world transform.
   */
  test("perspective sphere visibility uses normalized frustum-plane distances", (): void => {
    const horizontalTangent: number = 5 + Math.SQRT2;
    const verticalTangent: number = 2.5 + Math.hypot(1, 0.5);
    assert.deepEqual(namedFacts([
        ["visibleXY", (): boolean => visible({ x: 0, y: 0, z: -5 }, 0)],
        [
          "visibleXHorizontalTangent",
          (): boolean => visible({ x: horizontalTangent, y: 0, z: -5 }, 1),
        ],
        [
          "visibleXHorizontalTangent2",
          (): boolean =>
            visible({ x: horizontalTangent + 0.001, y: 0, z: -5 }, 1) === false,
        ],
        [
          "visibleXY2",
          (): boolean => visible({ x: 0, y: verticalTangent, z: -5 }, 1),
        ],
        [
          "visibleXY3",
          (): boolean =>
            visible({ x: 0, y: verticalTangent + 0.001, z: -5 }, 1) === false,
        ],
      ]), {
        visibleXY: true,
        visibleXHorizontalTangent: true,
        visibleXHorizontalTangent2: true,
        visibleXY2: true,
        visibleXY3: true,
      }, "perspective side planes use exact normalized sphere distance");
    assert.deepEqual(namedFacts([
        ["visibleXY", (): boolean => visible({ x: 0, y: 0, z: -0.5 }, 0.5)],
        [
          "visibleXY2",
          (): boolean => visible({ x: 0, y: 0, z: -0.499 }, 0.5) === false,
        ],
        ["visibleXY3", (): boolean => visible({ x: 0, y: 0, z: -10.5 }, 0.5)],
        [
          "visibleXY4",
          (): boolean => visible({ x: 0, y: 0, z: -10.501 }, 0.5) === false,
        ],
      ]), { visibleXY: true, visibleXY2: true, visibleXY3: true, visibleXY4: true }, "near and far planes include tangent spheres only");
    const half: number = Math.SQRT1_2;
    assert.ok(AutoMovieEngineProjection.intersectsPerspectiveFrustumSphere({
        camera: {
          position: { x: 1, y: 2, z: 3 },
          rotation: { x: 0, y: half, z: 0, w: half },
        },
        center: { x: -4, y: 2, z: 3 },
        radius: 0,
        near: 1,
        far: 10,
        halfY: 0.5,
        aspect: 2,
      }), "camera world placement resolves before the shared frustum test");
    assert.deepEqual(namedFacts([
        [
          "negativeRadiusRejected",
          (): boolean => visible({ x: 0, y: 0, z: -5 }, -1) === false,
        ],
      ]), { negativeRadiusRejected: true }, "invalid sphere radii fail closed");
  });
});

describe("AutoMovieEngineProjection.preparePerspectiveFrustumSphere", (): void => {
  /**
   * Reuse the fixed camera and crop across conservative sphere tests.
   *
   * Scenarios:
   *
   * 1. The right-half crop contains right-hand and exact centre points, clips
   *    a left-hand point, admits a right-tangent sphere, and rejects a point in
   *    front of the near plane.
   * 2. Repeated and out-of-order reads reuse the one camera and crop binding.
   * 3. A malformed crop still refuses on a side-plane read. Negative radius and
   *    depth-rejected spheres return false without raising that crop failure.
   *
   * @evidence contracts/development/common.md#meaningful-documentation Names crop contact, depth exclusion, repeated reads and failure ordering.
   * @evidence contracts/development/testing.md#behavioral-verification Reads the same typed camera and crop through the single-sphere and prepared operations. Uses input accessors to witness common preparation and probes a malformed delivery window.
   * @evidence contracts/development/testing.md#independent-expectations At depth five the cropped gate starts at world x zero, including that boundary, and its right slope of one takes a unit-radius sphere tangent at x = 5 + sqrt(2). A point at depth zero is in front of the one-metre near plane. The rotation is needed once per one-shot query, and side admission needs the crop only for the four depth-admitted queries.
   */
  test("reuse the fixed camera and crop across conservative sphere tests", (): void => {
    let rotations: number = 0;
    let crops: number = 0;
    const lens: Parameters<
      typeof AutoMovieEngineProjection.preparePerspectiveFrustumSphere
    >[0] = {
      ...perspectiveSphereLens,
      camera: {
        position: perspectiveSphereLens.camera.position,
        get rotation() {
          ++rotations;
          return perspectiveSphereLens.camera.rotation;
        },
      },
      get crop() {
        ++crops;
        return { left: 0.5, top: 0, right: 1, bottom: 1 };
      },
    };
    const spheres: readonly (readonly [IAutoMovieVector3, number])[] = [
      [{ x: 2, y: 0, z: -5 }, 0],
      [{ x: -0.01, y: 0, z: -5 }, 0],
      [{ x: 0, y: 0, z: -5 }, 0],
      [{ x: 5 + Math.SQRT2, y: 0, z: -5 }, 1],
      [{ x: 2, y: 0, z: 0 }, 0],
    ];
    const expected: boolean[] = [true, false, true, true, false];
    function readOne([center, radius]: (typeof spheres)[number]): boolean {
      return AutoMovieEngineProjection.intersectsPerspectiveFrustumSphere({
        camera: lens.camera,
        near: lens.near,
        far: lens.far,
        halfY: lens.halfY,
        aspect: lens.aspect,
        get crop() {
          return lens.crop;
        },
        center,
        radius,
      });
    }
    assert.deepEqual(spheres.map(readOne), expected, "one-shot visibility");
    assert.deepEqual({ rotations, crops }, { rotations: 5, crops: 4 }, "one-shot bindings");

    rotations = 0;
    crops = 0;
    const prepared =
      AutoMovieEngineProjection.preparePerspectiveFrustumSphere(lens);
    assert.deepEqual(spheres.map(([center, radius]) => prepared(center, radius)), expected, "prepared visibility stays independent of read order");
    assert.ok(prepared(...spheres[0]!), "returning to the first sphere");
    assert.deepEqual({ rotations, crops }, { rotations: 1, crops: 1 }, "prepared bindings");

    const malformed = AutoMovieEngineProjection.preparePerspectiveFrustumSphere({
      ...lens,
      crop: { left: 1, top: 0, right: 0, bottom: 1 },
    });
    assert.equal(malformed(spheres[0]![0], -1), false, "negative radius checks before crop");
    assert.equal(malformed(...spheres[4]!), false, "near depth checks before crop");
    assert.ok(throwsError(() => malformed(...spheres[0]!), "Delivery crop edges"), "admitted depth reaches the same crop refusal");
  });
});

describe("AutoMovieEngineProjection.resolvePoseKeypoints", (): void => {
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
  test("project posed joints, scene-world bones and node-local bones through a lens", (): void => {
    verifyDirectProjection();
    verifyWorldProjection();
    verifySceneProjection();
  });
});
