import {
  AutoMovieEngineCameraClearance,
  AutoMovieEngineViolationCollector,
} from "@automovie/engine";
import {
  IAutoMovieCamera,
  IAutoMovieCameraClearanceEnvelope,
  IAutoMovieCameraClearanceReport,
  IAutoMovieClip,
  IAutoMovieConstraintViolation,
  IAutoMovieModel,
  IAutoMovieSceneNode,
  IAutoMovieTransform,
  IAutoMovieVector3,
  type IAutoMoviePerformedShotSuccess,
  type IAutoMovieStagedSetSuccess,
  type IAutoMovieViolationCollector,
} from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";

import type { IFilmCameraClearanceAdapterOverrides } from "../../../../tooling/test-runner/src/support/engine/IFilmCameraClearanceAdapterOverrides";
import type { IFilmCameraClearanceAdapterResult } from "../../../../tooling/test-runner/src/support/engine/IFilmCameraClearanceAdapterResult";
import type { IFilmCameraClearanceBox } from "../../../../tooling/test-runner/src/support/engine/IFilmCameraClearanceBox";
import type { IFilmCameraClearanceEvaluationOverrides } from "../../../../tooling/test-runner/src/support/engine/IFilmCameraClearanceEvaluationOverrides";
import type { IFilmCameraClearanceSample } from "../../../../tooling/test-runner/src/support/engine/IFilmCameraClearanceSample";
import { assertFilmCameraClearanceArtifacts } from "../../../../tooling/test-runner/src/support/engine/assertFilmCameraClearanceArtifacts";
import { assertFilmCameraClearanceDeformation } from "../../../../tooling/test-runner/src/support/engine/assertFilmCameraClearanceDeformation";
import { assertFilmCameraClearanceEvaluation } from "../../../../tooling/test-runner/src/support/engine/assertFilmCameraClearanceEvaluation";
import { createModel } from "../../../../tooling/test-runner/src/support/engine/createModel";
import { createValidMotion } from "../../../../tooling/test-runner/src/support/engine/createValidMotion";
import { throwsError as throws } from "../../../../tooling/test-runner/src/support/throwsError";

/**
 * Camera body and parent-rig clearance use sampled interval bounds and a
 * current-revision gate over the represented portable geometry.
 *
 * Scenarios:
 *
 * 1. Exact sphere/box boundary contact blocks a static camera.
 * 2. Clear endpoints do not hide a midpoint wall penetration, including an
 *    authored camera key that does not land on the base fixed clock.
 * 3. A parent rig can collide while the camera body remains clear.
 * 4. A moving subject crossing a fixed camera is compared at the same samples.
 * 5. Rotation of an offset envelope carries the conservative arc, not merely its
 *    endpoint chord.
 * 6. A current clear result is publishable while a stale revision is not.
 * 7. Malformed clocks, boxes, duplicate obstacles, and changing identity sets are
 *    refused at the evaluator boundary.
 * 8. The adapter generates a clear report, while a stale geometry snapshot returns
 *    an addressed refusal.
 * 9. A zero-duration public evaluation still detects contact at its single
 *    fixed-clock instant.
 * 10. Artifact validation requires exactly one clear report per declared take, an
 *     exact carried sample plan, and retention of every base-clock instant.
 * 11. An evaluator throw remains addressed even when the thrown value refuses
 *     diagnostic string coercion.
 * 12. Overshooting interpolation and open loop seams are refused rather than
 *     trusted as endpoint-bounded motion.
 *
 * @evidence contracts/development/common.md#meaningful-documentation The scenarios identify static, moving and parent-envelope contacts, clearance reporting, revision gates, malformed inputs and the limits on interpolation.
 * @evidence contracts/development/testing.md#behavioral-verification The test evaluates clearance over the supplied camera and obstacle motions. It observes contact intervals, addressed failures and publishability, and runs the compiled report and artifact checks against those represented inputs.
 * @evidence contracts/development/testing.md#independent-expectations The tangency, midpoint wall and rotated offset positions are fixed by the fixture geometry. Matching revision stamps and fixed-clock samples determine report admission independently. The stale and zero-duration cases change only their clock or revision premise.
 */
export function test_engine_film_camera_clearance(): void {
  assertFilmCameraClearanceEvaluation({
    identity,
    box,
    envelope,
    evaluate,
    throws,
  });

  const heroCamera: IAutoMovieCamera = {
    id: "lens",
    transform: identity(2, 1.5, 0.35),
    fovY: 40,
    near: 0.1,
    far: 100,
    depthPrecision: { minimumDepthBits: 24, maximumStepMeters: 1 },
    clearance: envelope({ center: { x: 0, y: 0, z: 0 }, radius: 0.01 }),
  };
  const clearStage: IAutoMovieStagedSetSuccess = {
    success: true,
    mounts: [],
    scene: {
      id: "studio",
      name: null,
      cameras: [heroCamera],
      lights: [],
      nodes: [
        {
          id: "actor",
          model: "stickman",
          transform: identity(),
          pose: null,
          motion: null,
        },
        {
          id: "observer",
          model: "knightB",
          transform: identity(0, 0, 0.7),
          pose: null,
          motion: null,
        },
      ],
    },
  };
  const cameraMotion: IAutoMovieClip = {
    id: "camera-placement",
    name: null,
    duration: 2,
    loop: "none",
    tracks: [
      {
        channel: { kind: "node", node: heroCamera.id, path: "translation" },
        times: [0, 2],
        values: [2, 1.5, 0.35, 2, 1.5, 0.35],
        interpolation: "linear",
      },
    ],
  };
  const baseAdapterProps: Omit<
    Parameters<typeof AutoMovieEngineCameraClearance.compileCameraClearanceReports>[0],
    "out" | "runtime"
  > & {
    runtime: NonNullable<
      Parameters<
        typeof AutoMovieEngineCameraClearance.compileCameraClearanceReports
      >[0]["runtime"]
    >;
  } = {
    scene: clearStage.scene,
    hero: { camera: heroCamera, motion: cameraMotion },
    coverage: [],
    duration: 2,
    motions: {},
    objectMotions: [],
    models: runtimeModels(),
    runtime: {
      revision: "current",
      currentRevision: "current",
      sampleRate: 24,
    },
  };

  const accepted: IFilmCameraClearanceAdapterResult = inspectAdapter();
  TestValidator.predicate(
    "a current clear take keeps both endpoints and all 48 film intervals",
    accepted.out.items.length === 0 &&
      accepted.reports?.length === 1 &&
      accepted.reports[0]?.status === "clear" &&
      accepted.reports[0].intervals === 48 &&
      accepted.reports[0].sampleTimes.length === 49,
  );
  const performed: IAutoMoviePerformedShotSuccess = {
    success: true,
    plants: [],
    motions: { actor: createValidMotion() },
    shot: {
      id: "studio-take",
      name: null,
      scene: clearStage.scene.id,
      camera: heroCamera.id,
      duration: 2,
      cameraMotion,
      cameraClearance: accepted.reports,
      performances: [],
      objectMotions: [],
    },
  };
  assertFilmCameraClearanceArtifacts({ performed, clearStage });
  function inspectAdapter(
    over: IFilmCameraClearanceAdapterOverrides = {},
  ): IFilmCameraClearanceAdapterResult {
    const out: IAutoMovieViolationCollector =
      new AutoMovieEngineViolationCollector();
    const reports: ReturnType<
      typeof AutoMovieEngineCameraClearance.compileCameraClearanceReports
    > = AutoMovieEngineCameraClearance.compileCameraClearanceReports({
      ...baseAdapterProps,
      ...over,
      out,
    });
    return { reports, out };
  }

  const plainCamera: IAutoMovieCamera = { ...heroCamera, clearance: undefined };
  const plain: IFilmCameraClearanceAdapterResult = inspectAdapter({
    scene: { ...clearStage.scene, cameras: [plainCamera] },
    hero: { camera: plainCamera, motion: performed.shot.cameraMotion },
    runtime: undefined,
  });
  const noRuntime: IFilmCameraClearanceAdapterResult = inspectAdapter({
    runtime: undefined,
  });
  TestValidator.equals(
    "legacy camera and missing builder authority remain distinct",
    [
      [plain.reports, plain.out.items.length],
      [noRuntime.reports, noRuntime.out.items[0]?.path],
    ],
    [
      [undefined, 0],
      [undefined, "$input.cameraClearance"],
    ],
  );

  const missingGeometry: IFilmCameraClearanceAdapterResult = inspectAdapter({
    models: [],
  });
  const emptyGeometry: IFilmCameraClearanceAdapterResult = inspectAdapter({
    models: runtimeModels().map(
      (model: IAutoMovieModel): IAutoMovieModel => ({ ...model, parts: [] }),
    ),
  });
  TestValidator.predicate(
    "absent and empty obstacle geometry are addressed rather than skipped",
    [missingGeometry, emptyGeometry].every(
      ({ reports, out }: IFilmCameraClearanceAdapterResult): boolean =>
        reports === undefined &&
        out.items.length === clearStage.scene.nodes.length &&
        out.items.every((item: IAutoMovieConstraintViolation): boolean =>
          item.path.endsWith(".model"),
        ),
    ),
  );

  const propModel: IAutoMovieModel = { ...createModel(null), id: "prop" };
  const sourceNode: IAutoMovieSceneNode = clearStage.scene.nodes[0]!;
  const staticNode: IAutoMovieSceneNode = {
    ...sourceNode,
    id: "static-prop",
    model: "prop",
    transform: identity(20, 20, 20),
  };
  const movingNode: IAutoMovieSceneNode = {
    ...sourceNode,
    id: "moving-prop",
    model: "prop",
    transform: identity(30, 30, 30),
  };
  const alternateCamera: IAutoMovieCamera = { ...heroCamera, id: "cam-alt" };
  const animated: IFilmCameraClearanceAdapterResult = inspectAdapter({
    scene: {
      ...clearStage.scene,
      nodes: [...clearStage.scene.nodes, staticNode, movingNode],
      cameras: [...clearStage.scene.cameras, alternateCamera],
    },
    coverage: [{ camera: "cam-alt", cameraMotion: null, cameraIntent: [] }],
    models: [...runtimeModels(), propModel],
    objectMotions: [
      {
        id: "moving-prop-transform",
        name: null,
        duration: 2,
        loop: "none",
        tracks: [
          {
            channel: {
              kind: "node",
              node: "moving-prop",
              path: "translation",
            },
            times: [0, 2],
            values: [30, 30, 30, 31, 31, 31],
            interpolation: "linear",
          },
          {
            channel: {
              kind: "node",
              node: "moving-prop",
              path: "rotation",
            },
            times: [0, 2],
            values: [0, 0, 0, 1, 0, 0, 1, 0],
            interpolation: "linear",
          },
          {
            channel: {
              kind: "node",
              node: "moving-prop",
              path: "scale",
            },
            times: [0, 2],
            values: [1, 1, 1, 2, 2, 2],
            interpolation: "linear",
          },
        ],
      },
    ],
  });
  TestValidator.predicate(
    "static and moving obstacles share the clock across hero and coverage takes",
    animated.out.items.length === 0 &&
      animated.reports?.length === 2 &&
      animated.reports.every(
        (report: IAutoMovieCameraClearanceReport): boolean =>
          report.status === "clear",
      ),
  );

  const contact: IAutoMovieVector3 = staticNode.transform.translation;
  const offClockCameraMotion: IAutoMovieClip = {
    id: "off-clock-camera-contact",
    name: null,
    duration: 2,
    loop: "repeat",
    tracks: [
      {
        channel: {
          kind: "node",
          node: heroCamera.id,
          path: "translation",
        },
        times: [0, 1 / 48, 1 / 24, 2],
        values: [
          contact.x + 100,
          contact.y,
          contact.z,
          contact.x,
          contact.y,
          contact.z,
          contact.x + 100,
          contact.y,
          contact.z,
          contact.x + 100,
          contact.y,
          contact.z,
        ],
        interpolation: "linear",
      },
      {
        channel: {
          kind: "node",
          node: heroCamera.id,
          path: "rotation",
        },
        times: [0, 2],
        values: [0, 0, 0, 1, 0, 0, 0, -1],
        interpolation: "linear",
      },
    ],
  };
  const offClockContact: IFilmCameraClearanceAdapterResult = inspectAdapter({
    scene: {
      ...clearStage.scene,
      nodes: [...clearStage.scene.nodes, staticNode],
    },
    hero: { camera: heroCamera, motion: offClockCameraMotion },
    motions: {},
    objectMotions: [],
    models: [...runtimeModels(), propModel],
  });
  TestValidator.predicate(
    "an unaligned camera key refines the builder clock before interval sweep",
    offClockContact.reports === undefined &&
      offClockContact.out.items.some(
        (item: IAutoMovieConstraintViolation): boolean =>
          item.path.endsWith(".clearance.body") &&
          item.expected.includes('obstacle "static-prop"'),
      ),
  );
  const hostileCoercionMotion: IAutoMovieClip =
    assertFilmCameraClearanceDeformation({
      performed,
      clearStage,
      heroCamera,
      sourceNode,
      movingNode,
      propModel,
      inspectAdapter,
      runtimeModels,
      identity,
      offClockCameraMotion,
      runtime: baseAdapterProps.runtime,
    });

  const rigCamera: IAutoMovieCamera = {
    ...heroCamera,
    clearance: envelope(
      { center: { x: 0, y: 100, z: 0 }, radius: 0.01 },
      { center: { x: 0, y: 0, z: 0 }, radius: 3 },
    ),
  };
  const rigBlocked: IFilmCameraClearanceAdapterResult = inspectAdapter({
    scene: { ...clearStage.scene, cameras: [rigCamera] },
    hero: { camera: rigCamera, motion: performed.shot.cameraMotion },
  });
  TestValidator.predicate(
    "performance addresses a parent-rig contact at its own member",
    rigBlocked.reports === undefined &&
      rigBlocked.out.items.some(
        (item: IAutoMovieConstraintViolation): boolean =>
          item.path.endsWith(".clearance.parentRig") &&
          item.expected.includes("parent-rig"),
      ),
  );

  const staleBeforeGeometry: IFilmCameraClearanceAdapterResult = inspectAdapter(
    {
      models: [],
      hero: { camera: heroCamera, motion: hostileCoercionMotion },
      runtime: {
        revision: "old",
        currentRevision: "current",
        sampleRate: 24,
      },
    },
  );
  TestValidator.predicate(
    "stale revision is addressed before geometry or motion is read",
    staleBeforeGeometry.reports === undefined &&
      staleBeforeGeometry.out.items.length === 1 &&
      staleBeforeGeometry.out.items[0]?.path ===
        "$input.cameraClearance.currentRevision",
  );
}

function identity(
  x: number = 0,
  y: number = 0,
  z: number = 0,
): IAutoMovieTransform {
  return {
    translation: { x, y, z },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

function box(
  center: IAutoMovieVector3,
  half: number = 0.1,
): IFilmCameraClearanceBox {
  return {
    min: { x: center.x - half, y: center.y - half, z: center.z - half },
    max: { x: center.x + half, y: center.y + half, z: center.z + half },
  };
}

function envelope(
  body: IAutoMovieCameraClearanceEnvelope["body"] = {
    center: { x: 0, y: 0, z: 0 },
    radius: 0.1,
  },
  parentRig: IAutoMovieCameraClearanceEnvelope["parentRig"] = null,
): IAutoMovieCameraClearanceEnvelope {
  return { body, parentRig };
}

function evaluate(
  over: IFilmCameraClearanceEvaluationOverrides = {},
): ReturnType<typeof AutoMovieEngineCameraClearance.evaluateCameraClearance> {
  return AutoMovieEngineCameraClearance.evaluateCameraClearance({
    camera: "camera-main",
    envelope: over.envelope ?? envelope(),
    revision: over.revision ?? "revision-7",
    currentRevision: over.currentRevision ?? "revision-7",
    sampleRate: over.sampleRate ?? 1,
    duration: over.duration ?? 1,
    samples:
      over.samples ??
      [0, 1].map(
        (time: number): IFilmCameraClearanceSample => ({
          time,
          camera: identity(),
          obstacles: [{ node: "wall", bounds: box({ x: 5, y: 0, z: 0 }) }],
        }),
      ),
  });
}

function runtimeModels(): IAutoMovieModel[] {
  return [
    { ...createModel(), id: "stickman" },
    { ...createModel(), id: "knightB" },
  ];
}
