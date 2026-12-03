import type {
  IAutoMovieCamera,
  IAutoMovieClip,
  IAutoMovieCompiledContractRealization,
  IAutoMovieRealizeShotContractProps,
  IAutoMovieResolvedCamera,
  IAutoMovieShotContractSubjectReader,
  IAutoMovieSubjectBox,
  IAutoMovieTransform,
} from "@automovie/interface";

import { AutoMovieEngineCamera } from "../AutoMovieEngineCamera";
import { AutoMovieEngineCameraClearance } from "../AutoMovieEngineCameraClearance";
import { AutoMovieEngineProjection } from "../AutoMovieEngineProjection";

/*
 * Grade the live camera at one shot-local second against the contract's
 * required subjects: how many resolve to a placement, how many of their world
 * boxes the frustum holds, and the depth precision the camera's clip planes
 * give over the depths those boxes span. Without a live camera or a raster the
 * sample fails with a not-a-number depth report. A shot whose camera moves
 * records the placement it measured, copied so it never aliases the staged
 * vectors; a shot with no move records none.
 */
export function realizeShotCameraOutcome(
  input: realizeShotCameraOutcome.IInput,
  reader: {
    placementAt(subject: string, t: number): IAutoMovieTransform;
    subjectBox(
      subject: string,
      placement: IAutoMovieTransform,
      t: number,
    ): IAutoMovieSubjectBox;
  },
  t: number,
): realizeShotCameraOutcome.IOutcome {
  return realizeShotCameraOutcome.prepareRealizeShotCameraOutcome(input, () => (t) =>
    input.requiredSubjects.map((subject) => () => {
      const placement: IAutoMovieTransform = reader.placementAt(subject, t);
      return () => reader.subjectBox(subject, placement, t);
    }),
  )(t);
}

/*
 * Input and result contracts for one camera grade on the shot clock.
 */
export namespace realizeShotCameraOutcome {
  /*
   * What the camera grade reads from the realization's props.
   */
  export interface IInput {
    /*
     * The contract's required camera subjects.
     */
    requiredSubjects: readonly string[];

    /*
     * The staged cameras.
     */
    cameras: readonly IAutoMovieCamera[];

    /*
     * The shot's live camera id.
     */
    camera: string;

    /*
     * The shot's camera move, or null for a locked-off camera.
     */
    cameraMotion: IAutoMovieClip | null;

    /*
     * The raster the camera is graded on, or undefined without one.
     */
    frameFormat: IAutoMovieRealizeShotContractProps["frameFormat"];
  }

  /*
   * One graded camera sample.
   */
  export type IOutcome =
    IAutoMovieCompiledContractRealization["camera"][number];

  /** Prepare the camera, then grade its required subjects at a shot second. */
  export function prepareRealizeShotCameraOutcome(
    input: realizeShotCameraOutcome.IInput,
    prepareSubjects: () => ReturnType<IAutoMovieShotContractSubjectReader["prepareCameraSubjects"]>,
  ): (t: number) => realizeShotCameraOutcome.IOutcome {
    const required: readonly string[] = input.requiredSubjects;
    const camera: IAutoMovieCamera | undefined = input.cameras.find(
      (candidate: IAutoMovieCamera): boolean => candidate.id === input.camera,
    );
    const frameFormat: IAutoMovieRealizeShotContractProps["frameFormat"] =
      input.frameFormat;
    if (camera === undefined || frameFormat === undefined)
      return (t: number): realizeShotCameraOutcome.IOutcome => ({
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
    return (t: number): realizeShotCameraOutcome.IOutcome => {
    const resolved: IAutoMovieResolvedCamera = resolveCamera(t);
    let resolvedSubjects: number = 0;
    let readableSubjects: number = 0;
    let requiredNear: number = Number.POSITIVE_INFINITY;
    let requiredFar: number = Number.NEGATIVE_INFINITY;
    for (const subject of sampleSubjects(t))
      try {
        // A node subject is boxed through its orientation as well as its root,
        // because a yawed element fills a different world box than the same
        // geometry facing down an axis, and the solve framed it the same way.
        const boxAtPlacement: () => IAutoMovieSubjectBox = subject();
        ++resolvedSubjects;
        const box: IAutoMovieSubjectBox = boxAtPlacement();
        for (const x of [box.min.x, box.max.x])
          for (const y of [box.min.y, box.max.y])
            for (const z of [box.min.z, box.max.z]) {
              const depth: number = AutoMovieEngineProjection.projectToNdc(
                resolved,
                { x, y, z },
                halfY,
                aspect,
                frameFormat.crop,
              ).depth;
              requiredNear = Math.min(requiredNear, depth);
              requiredFar = Math.max(requiredFar, depth);
            }
        if (
          AutoMovieEngineProjection.intersectsPerspectiveFrustumBox({
            camera: resolved,
            min: box.min,
            max: box.max,
            near: camera.near,
            far: camera.far,
            halfY,
            aspect,
            crop: frameFormat.crop,
          })
        )
          ++readableSubjects;
      } catch {
        // Placement or boxing failure leaves this subject unreadable. A boxing
        // failure may occur after its placement incremented resolvedSubjects.
      }
    const depthPrecision: realizeShotCameraOutcome.IOutcome["depthPrecision"] =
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
}
