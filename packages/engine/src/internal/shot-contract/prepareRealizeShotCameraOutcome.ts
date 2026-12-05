import type {
  IAutoMovieCamera,
  IAutoMovieRealizeShotContractProps,
  IAutoMovieResolvedCamera,
  IAutoMovieShotContractSubjectReader,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

import { AutoMovieEngineCamera } from "../../film/AutoMovieEngineCamera";
import { AutoMovieEngineCameraClearance } from "../../film/AutoMovieEngineCameraClearance";
import { AutoMovieEngineProjection } from "../../film/AutoMovieEngineProjection";
import { projectFrustumBox } from "../camera-projection/projectFrustumBox";
import type { ICameraOutcome } from "./ICameraOutcome";
import type { IShotCameraOutcomeInput } from "./IShotCameraOutcomeInput";

/**
 * Prepare the camera, then grade its required subjects at a shot second.
 *
 * Counts the subjects that resolve to a placement and the boxes the frustum
 * holds, and grades the clip-plane depth precision over the depths those boxes
 * span. Without a live camera or a raster every sample fails with a
 * not-a-number depth report. A moving camera records the placement it measured
 * as a copy that never aliases the staged vectors.
 */
export function prepareRealizeShotCameraOutcome(
  input: IShotCameraOutcomeInput,
  prepareSubjects: () => ReturnType<IAutoMovieShotContractSubjectReader["prepareCameraSubjects"]>,
): (t: number) => ICameraOutcome {
  const required: readonly string[] = input.requiredSubjects;
  const camera: IAutoMovieCamera | undefined = input.cameras.find(
    (candidate: IAutoMovieCamera): boolean => candidate.id === input.camera,
  );
  const frameFormat: IAutoMovieRealizeShotContractProps["frameFormat"] =
    input.frameFormat;
  if (camera === undefined || frameFormat === undefined)
    return (t: number): ICameraOutcome => ({
      time: t,
      depthPrecision: AutoMovieEngineCameraClearance.evaluateAutoMovieCameraDepthPrecision({
        camera: input.camera,
        time: t,
        near: null,
        far: null,
        requiredNear: null,
        requiredFar: null,
        constraint: null,
      }),
      requiredSubjects: required.length,
      resolvedSubjects: 0,
      readableSubjects: 0,
      passed: false,
    });
  const resolveCamera: (t: number) => IAutoMovieResolvedCamera = AutoMovieEngineCamera.prepareResolveCameraAt(
    camera.transform,
    input.cameraMotion,
    camera.id,
  );
  const halfY: number = Math.tan((camera.fovY * Math.PI) / 360);
  const aspect: number = frameFormat.width / frameFormat.height;
  const sampleSubjects = prepareSubjects();
  return (t: number): ICameraOutcome => {
    const resolved: IAutoMovieResolvedCamera = resolveCamera(t);
    let resolvedSubjects: number = 0;
    let readableSubjects: number = 0;
    let requiredNear: number = Number.POSITIVE_INFINITY;
    let requiredFar: number = Number.NEGATIVE_INFINITY;
    function readDepth(depth: number): void {
      requiredNear = Math.min(requiredNear, depth);
      requiredFar = Math.max(requiredFar, depth);
    }
    for (const subject of sampleSubjects(t))
    try {
      // A node subject is boxed through its orientation as well as its root,
      // because a yawed element fills a different world box than the same
      // geometry facing down an axis, and the solve framed it the same way.
      const boxAtPlacement: () => IAutoMovieSubjectBox = subject();
      ++resolvedSubjects;
      const box: IAutoMovieSubjectBox = boxAtPlacement();
      if (
        projectFrustumBox(
          {
            camera: resolved,
            min: box.min,
            max: box.max,
            near: camera.near,
            far: camera.far,
            halfY,
            aspect,
          },
          AutoMovieEngineProjection.deliveryCropNdc(frameFormat.crop),
          readDepth,
        )
      )
        ++readableSubjects;
    } catch {
      // Placement or boxing failure leaves this subject unreadable. A boxing
      // failure may occur after its placement incremented resolvedSubjects.
    }
    const depthPrecision: ICameraOutcome["depthPrecision"] =
    AutoMovieEngineCameraClearance.evaluateAutoMovieCameraDepthPrecision({
      camera: camera.id,
      time: t,
      near: camera.near,
      far: camera.far,
      requiredNear: resolvedSubjects === 0 ? null : requiredNear,
      requiredFar: resolvedSubjects === 0 ? null : requiredFar,
      constraint: camera.depthPrecision,
    });
    return {
    time: t,
    ...(input.cameraMotion === null
      ? {}
      : {
          placement: {
            position: { ...resolved.position },
            rotation: { ...resolved.rotation },
          },
        }),
    depthPrecision,
    requiredSubjects: required.length,
    resolvedSubjects,
    readableSubjects,
    passed:
      resolvedSubjects === required.length &&
      readableSubjects === required.length &&
      depthPrecision.passed,
  };
  };
}
