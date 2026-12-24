import { AutoMovieGeometryResultOperations } from "@automovie/geometry";
import {
  IAutoMovieCompiledShotSource,
  IAutoMovieGeometryResult,
  IAutoMovieVector3,
  type IAutoMovieGeometryActorReader,
  type IAutoMovieGeometryError,
  type IAutoMovieGeometryMeasurementInput,
  type IAutoMovieGeometryQueryCamera,
  type IAutoMovieProjectToNdc,
  type IAutoMovieResolvedCamera,
  type IAutoMovieResult,
} from "@automovie/interface";

import { prepareResolveCameraAt } from "./camera-moves/prepareResolveCameraAt";
import { projectToNdc } from "./camera-projection/projectToNdc";
import { createGeometryActorReader } from "./createGeometryActorReader";
import { prepareBodyPoints } from "./geometry-actor-reader/prepareBodyPoints";
import { placeBodyInFrame } from "./geometry-sight/placeBodyInFrame";

/**
 * Project the requested actors through the sampled camera and delivery crop at
 * shot-local seconds.
 *
 * The root counts and `minimumRootPointMargin` speak of each actor's root
 * point. `fullyInFrameSubjects`, `partlyInFrameSubjects` and
 * `outsideFrameSubjects` speak of whole bodies, every drawn vertex in its pose,
 * so an actor whose head is cut off is counted as partly in the picture.
 * `minimumRootPointMargin` is the least distance of a root point in front of the
 * camera from the edge of the picture, in halves of the picture, and -1 when none
 * is in front. `minimumBodyMargin` is the least distance of any vertex in front of the
 * camera from the edge of the picture, in halves of the picture, negative
 * outside. It is left out when no vertex is in front of the camera.
 *
 * `occlusionMeasured` is false, because a body behind another is found from
 * drawn pixels by the camera inspection, not from projected points.
 */
export function measureGeometryCamera(
  props: IAutoMovieGeometryMeasurementInput,
  request: IAutoMovieGeometryQueryCamera,
): IAutoMovieResult<IAutoMovieGeometryResult, IAutoMovieGeometryError, null> {
  const reader: IAutoMovieGeometryActorReader = createGeometryActorReader(
    props.compiled,
  );
  const shots: ReadonlyMap<string, IAutoMovieCompiledShotSource> =
    props.compiled;

  const compiled: IAutoMovieCompiledShotSource | undefined = shots.get(
    request.shot,
  );

  const contract: ReturnType<typeof props.design.shots.get> =
    props.design.shots.get(request.shot);

  if (compiled === undefined || contract === undefined)
    return AutoMovieGeometryResultOperations.refuseGeometry("measurement",
      `Shot "${request.shot}" is not current compiled output. Compile it before a camera query.`,
      { path: "$input.request.shot", value: request.shot },
    );

  if (request.time < 0 || request.time > compiled.shot.duration)
    return AutoMovieGeometryResultOperations.refuseGeometry("measurement",
      `Camera sample time ${request.time} is outside shot "${request.shot}" duration 0..${compiled.shot.duration}. Choose a current in-range time.`,
      { path: "$input.request.time", value: request.time },
    );

  if (
    request.subjects.length === 0 ||
    new Set(request.subjects).size !== request.subjects.length
  )
    return AutoMovieGeometryResultOperations.refuseGeometry("measurement",
      "Camera subjects must be a non-empty list of unique compiled scene-node ids. Correct the subjects.",
      { path: "$input.request.subjects", value: request.subjects },
    );

  const camera:
    | IAutoMovieCompiledShotSource["scene"]["cameras"][number]
    | undefined = compiled.scene.cameras.find(
    (item: IAutoMovieCompiledShotSource["scene"]["cameras"][number]): boolean =>
      item.id === compiled.shot.camera,
  );

  if (camera === undefined)
    return AutoMovieGeometryResultOperations.refuseGeometry("measurement",
      `Shot "${request.shot}" references missing camera "${compiled.shot.camera}". Recompile corrected source.`,
      { path: "$input.request.shot", value: request.shot },
    );

  if (props.design.production === null)
    return AutoMovieGeometryResultOperations.refuseGeometry("measurement",
      "Camera measurement requires current production frame format. Restore production design and compile.",
      { path: "$input.design.production", value: null },
    );

  const resolvedCamera: IAutoMovieResolvedCamera = prepareResolveCameraAt(
    camera.transform,
    compiled.shot.cameraMotion,
    camera.id,
  )(request.time);

  const halfY: number = Math.tan((camera.fovY * Math.PI) / 360);

  const aspect: number =
    props.design.production.frameFormat.width /
    props.design.production.frameFormat.height;

  const crop: typeof props.design.production.frameFormat.crop =
    props.design.production.frameFormat.crop;

  const subjects: string[] = request.subjects.filter((subject) =>
    compiled.scene.nodes.some((node) => node.id === subject),
  );
  const positionResult = reader.preparePositions(compiled, subjects)(
    request.time,
  );
  if (!positionResult.success) return positionResult;
  const positions = positionResult.value;
  const samples: IMeasureGeometryCameraSample[] = positions.map(
    (point: IAutoMovieVector3): IMeasureGeometryCameraSample => {
      const projection: IAutoMovieProjectToNdc.IResult = projectToNdc(
        resolvedCamera,
        point,
        halfY,
        aspect,
        crop,
      );
      return { projection };
    },
  );

  const bodies: ReturnType<typeof placeBodyInFrame>[] = [];
  for (const subject of subjects) {
    const found = reader.find(subject, request.shot);
    if (!found.success) return found;
    const spatial = reader.prepareSpatial(found.value)(request.time);
    if (!spatial.success) return spatial;
    bodies.push(
      placeBodyInFrame(
        prepareBodyPoints(found.value)(spatial.value).map(
          (point: IAutoMovieVector3): IAutoMovieProjectToNdc.IResult =>
            projectToNdc(resolvedCamera, point, halfY, aspect, crop),
        ),
        camera,
      ),
    );
  }
  const countBodies = (frame: (typeof bodies)[number]["frame"]): number =>
    bodies.filter((body): boolean => body.frame === frame).length;
  const minimumBodyMargin: number = bodies.reduce(
    (margin: number, body): number => Math.min(margin, body.margin),
    Number.POSITIVE_INFINITY,
  );

  const inDepth: typeof samples = samples.filter(
    ({ projection }: (typeof samples)[number]): boolean =>
      projection.depth >= camera.near && projection.depth <= camera.far,
  );

  const inFrame: typeof samples = inDepth.filter(
    ({ projection }: (typeof samples)[number]): boolean =>
      Math.abs(projection.ndcX) <= 1 && Math.abs(projection.ndcY) <= 1,
  );

  // A point behind the camera projects to a mirrored place, which has no margin.
  const inFront: typeof samples = samples.filter(
    ({ projection }: (typeof samples)[number]): boolean =>
      projection.depth >= camera.near,
  );
  const minimumRootPointMargin: number =
    inFront.length === 0
      ? -1
      : inFront.reduce(
          (margin: number, { projection }: (typeof samples)[number]): number =>
            Math.min(
              margin,
              1 - Math.abs(projection.ndcX),
              1 - Math.abs(projection.ndcY),
            ),
          Number.POSITIVE_INFINITY,
        );

  return {
    success: true,
    value: {
      kind: "measurement",
      values: {
        requestedSubjects: request.subjects.length,
        resolvedSubjectRootPoints: samples.length,
        missingSubjects: request.subjects.length - samples.length,
        inDepthRangeRootPoints: inDepth.length,
        inFrameRootPoints: inFrame.length,
        clippedOrBehindRootPoints: samples.length - inDepth.length,
        outsideFrameRootPoints: inDepth.length - inFrame.length,
        minimumRootPointMargin,
        fullyInFrameSubjects: countBodies("inside"),
        partlyInFrameSubjects: countBodies("across"),
        outsideFrameSubjects: countBodies("outside"),
        ...(minimumBodyMargin === Number.POSITIVE_INFINITY
          ? {}
          : { minimumBodyMargin }),
        maxAllowedOcclusionRatio: contract.camera.maxOcclusionRatio,
        occlusionMeasured: false,
        sampledTime: request.time,
      },
    },
  };
}

interface IMeasureGeometryCameraSample {
  projection: IAutoMovieProjectToNdc.IResult;
}
