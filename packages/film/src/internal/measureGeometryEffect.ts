import {
  AutoMovieGeometryObservationOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryResultOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import {
  IAutoMovieCompiledShotSource,
  IAutoMovieGeometryResult,
  IAutoMovieVector3,
  type IAutoMovieEffectSample,
  type IAutoMovieGeometryActorReader,
  type IAutoMovieGeometryError,
  type IAutoMovieGeometryMeasurementInput,
  type IAutoMovieGeometryQueryEffect,
  type IAutoMovieResolvedCamera,
  type IAutoMovieResult,
} from "@automovie/interface";
import { AutoMovieKinematicsSequence } from "@automovie/kinematics";

import { prepareResolveCameraAt } from "./camera-moves/prepareResolveCameraAt";
import { projectToNdc } from "./camera-projection/projectToNdc";
import { resolveDeliveryCrop } from "./camera-projection/resolveDeliveryCrop";
import { createGeometryActorReader } from "./createGeometryActorReader";
import { prepareBodyPoints } from "./geometry-actor-reader/prepareBodyPoints";
import { prepareParticleTransmittance } from "./geometry-sight/prepareParticleTransmittance";
import { findParticleProfileFault } from "./particle-profile/findParticleProfileFault";
import { readParticleProfile } from "./particle-profile/readParticleProfile";

/**
 * Sample one compiled effect cue at shot-local seconds and report its
 * particles and how much light they let through to the camera.
 *
 * `particleCount` counts the drawn particles, which the recipe's budget thins
 * with distance and caps. `liveParticleCount` counts all that live at the time,
 * and `density` is their number per cubic metre.
 *
 * `pictureTransmittance` is the mean share of light that passes the particles
 * over the whole picture. For each subject in the picture,
 * `transmittance:<id>` is the mean share over sight lines to its body, and
 * `leastTransmittance:<id>` is the smallest. `visibilityRisk` is the largest
 * mean share lost on the way to a subject, or over the picture when no subject
 * is asked for or none is in it. Zero means that nothing is veiled, one that
 * nothing is seen.
 *
 * Only the particles count here. Whether another body hides the subject is
 * measured from drawn pixels by the camera inspection.
 */
export function measureGeometryEffect(
  props: IAutoMovieGeometryMeasurementInput,
  request: IAutoMovieGeometryQueryEffect,
): IAutoMovieResult<IAutoMovieGeometryResult, IAutoMovieGeometryError, null> {
  const reader: IAutoMovieGeometryActorReader = createGeometryActorReader(
    props.compiled,
  );
  const shots: ReadonlyMap<string, IAutoMovieCompiledShotSource> =
    props.compiled;

  if (request.time < 0)
    return AutoMovieGeometryResultOperations.refuseGeometry("measurement",
      `Effect sample time ${request.time} is invalid. Choose a non-negative shot time.`,
      { path: "$input.request.time", value: request.time },
    );

  const compiled: IAutoMovieCompiledShotSource | undefined = shots.get(
    request.shot,
  );

  if (compiled === undefined)
    return AutoMovieGeometryResultOperations.refuseGeometry("measurement",
      `Shot "${request.shot}" has no current compiled source. Recompile it before effect measurement.`,
      { path: "$input.request.shot", value: request.shot },
    );

  if (request.time > compiled.shot.duration)
    return AutoMovieGeometryResultOperations.refuseGeometry("measurement",
      `Effect sample time ${request.time} exceeds shot "${request.shot}" duration ${compiled.shot.duration}.`,
      { path: "$input.request.time", value: request.time },
    );

  const zoneEffects: IAutoMovieCompiledShotSource["effects"] =
    compiled.effects.filter(
      (candidate: IAutoMovieCompiledShotSource["effects"][number]): boolean =>
        candidate.zone === request.zone,
    );

  const effect: IAutoMovieCompiledShotSource["effects"][number] | undefined =
    zoneEffects.find(
      (candidate: IAutoMovieCompiledShotSource["effects"][number]): boolean =>
        request.time >= candidate.start && request.time < candidate.end,
    ) ?? (zoneEffects.length === 1 ? zoneEffects[0] : undefined);

  if (effect === undefined)
    return AutoMovieGeometryResultOperations.refuseGeometry("measurement",
      zoneEffects.length === 0
        ? `Shot "${request.shot}" has no compiled effect cue for zone "${request.zone}".`
        : `Shot "${request.shot}" has no unambiguous effect cue for zone "${request.zone}" at ${request.time}s.`,
      { path: "$input.request.zone", value: request.zone },
    );

  const camera:
    | IAutoMovieCompiledShotSource["scene"]["cameras"][number]
    | undefined = compiled.scene.cameras.find(
    (
      candidate: IAutoMovieCompiledShotSource["scene"]["cameras"][number],
    ): boolean => candidate.id === compiled.shot.camera,
  );

  if (camera === undefined)
    return AutoMovieGeometryResultOperations.refuseGeometry("measurement",
      `Shot "${request.shot}" has no current compiled camera "${compiled.shot.camera}".`,
      { path: "$input.request.shot", value: request.shot },
    );

  if (props.design.production === null)
    return AutoMovieGeometryResultOperations.refuseGeometry("measurement",
      "Effect measurement requires current production frame format. Restore production design and compile.",
      { path: "$input.design.production", value: null },
    );

  const cameraTransform: IAutoMovieResolvedCamera = prepareResolveCameraAt(
    camera.transform,
    compiled.shot.cameraMotion,
    camera.id,
  )(request.time);

  const center: IAutoMovieVector3 = {
    x: (effect.bounds.min.x + effect.bounds.max.x) / 2,
    y: (effect.bounds.min.y + effect.bounds.max.y) / 2,
    z: (effect.bounds.min.z + effect.bounds.max.z) / 2,
  };

  const cameraDistance: number = AutoMovieGeometryVector3.length(
    AutoMovieGeometryVector3.subtract(cameraTransform.position, center),
  );

  const sample: IAutoMovieEffectSample = AutoMovieKinematicsSequence.prepareEffectSample(effect)(
    request.time,
    cameraDistance,
  );

  const volume: number =
    (effect.bounds.max.x - effect.bounds.min.x) *
    (effect.bounds.max.y - effect.bounds.min.y) *
    (effect.bounds.max.z - effect.bounds.min.z);

  const direction: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
    cameraTransform.rotation,
    {
      x: 0,
      y: 0,
      z: -1,
    },
  );

  const intersectionLength: number = rayBoundsIntersectionLength(
    cameraTransform.position,
    direction,
    effect.bounds,
    camera.far,
  );

  const subjects: string[] = request.subjects ?? [];

  if (new Set(subjects).size !== subjects.length)
    return AutoMovieGeometryResultOperations.refuseGeometry("measurement",
      "Effect subjects must be unique compiled scene-node ids.",
      { path: "$input.request.subjects", value: subjects },
    );

  const positionResult = reader.preparePositions(compiled, subjects)(
    request.time,
  );
  if (!positionResult.success) return positionResult;
  const positions = positionResult.value;
  const insideSubjects: number = positions.filter(
    (position: IAutoMovieVector3): boolean =>
      pointInsideBounds(position, effect.bounds),
  ).length;

  // The cloud is as dense wherever the camera stands and however few particles
  // are drawn, so neither limit of the recipe's budget may enter this count.
  const { recipe } = effect;
  const live: number = AutoMovieKinematicsSequence.prepareEffectSample({
    ...effect,
    recipe: { ...recipe, budget: { maxParticles: Infinity, lodDistance: Infinity } },
  })(request.time).particles.length;
  const density: number = live / volume;

  const maximumOpacity: number =
    effect.recipe.particle.opacity.max * sample.intensity;

  const profile = readParticleProfile(recipe.particle);
  // A shape may reach beyond the card that a profile is stated on.
  const fault: string | null = recipe.particle.shape === undefined
    ? findParticleProfileFault(profile)
    : null;
  if (fault !== null)
    return AutoMovieGeometryResultOperations.refuseGeometry("measurement",
      `Effect "${effect.id}" cannot be drawn. ${fault}`,
      { path: `$input.compiled.effects["${effect.id}"].recipe.particle.profile`, value: profile },
    );
  const transmittance = prepareParticleTransmittance(
    cameraTransform,
    sample.particles,
    profile,
    recipe.particle.shape === undefined ? recipe.particle.turn : undefined,
  );
  const { width, height, crop } = props.design.production.frameFormat;
  const aspect: number = width / height;
  const halfY: number = Math.tan((camera.fovY * Math.PI) / 360);

  const veils: Record<string, number> = {};
  const losses: number[] = [];
  for (const subject of subjects) {
    const found = reader.find(subject, request.shot);
    if (!found.success) return found;
    const spatial = reader.prepareSpatial(found.value)(request.time);
    if (!spatial.success) return spatial;
    const seen: IAutoMovieVector3[] = prepareBodyPoints(found.value)(
      spatial.value,
    ).filter((point: IAutoMovieVector3): boolean => {
      const { depth, ndcX, ndcY } = projectToNdc(
        cameraTransform,
        point,
        halfY,
        aspect,
        crop,
      );
      return (
        depth >= camera.near &&
        depth <= camera.far &&
        Math.abs(ndcX) <= 1 &&
        Math.abs(ndcY) <= 1
      );
    });
    if (seen.length === 0) continue;
    const stride: number = Math.max(1, seen.length / SIGHT_LINES);
    const passed: number[] = Array.from(
      { length: Math.min(seen.length, SIGHT_LINES) },
      (_: unknown, index: number): number =>
        transmittance(seen[Math.floor(index * stride)]!),
    );
    const mean: number = meanOf(passed);
    veils[`transmittance:${subject}`] = mean;
    veils[`leastTransmittance:${subject}`] = passed.reduce(
      (least: number, item: number): number => Math.min(least, item),
      1,
    );
    losses.push(1 - mean);
  }

  const { left, right, top, bottom } = resolveDeliveryCrop(crop);
  const columns: number = Math.max(
    1,
    Math.round((PICTURE_ROWS * aspect * (right - left)) / (bottom - top)),
  );
  const pictureTransmittance: number = meanOf(
    Array.from(
      { length: PICTURE_ROWS * columns },
      (_: unknown, index: number): number =>
        transmittance(
          AutoMovieGeometryVector3.add(
            cameraTransform.position,
            AutoMovieGeometryQuaternion.rotateVector(cameraTransform.rotation, {
              x:
                (left + ((right - left) * ((index % columns) + 0.5)) / columns - 0.5) *
                2 * halfY * aspect * camera.far,
              y:
                (0.5 -
                  top -
                  ((bottom - top) * (Math.floor(index / columns) + 0.5)) /
                    PICTURE_ROWS) *
                2 * halfY * camera.far,
              z: -camera.far,
            }),
          ),
        ),
    ),
  );

  const visibilityRisk: number =
    losses.length === 0
      ? 1 - pictureTransmittance
      : losses.reduce(
          (most: number, item: number): number => Math.max(most, item),
          0,
        );

  return {
    success: true,
    value: {
      kind: "measurement",
      values: {
        active: sample.active,
        sampledTime: sample.time,
        particleCount: sample.particles.length,
        liveParticleCount: live,
        particleCap: effect.recipe.budget.maxParticles,
        intensity: sample.intensity,
        density,
        minimumOpacity: effect.recipe.particle.opacity.min * sample.intensity,
        maximumOpacity,
        cameraDistance,
        cameraIntersectionLength: intersectionLength,
        subjectCount: subjects.length,
        subjectsInside: insideSubjects,
        ...veils,
        pictureTransmittance,
        visibilityRisk,
        representativeFrame: Math.round(
          sample.time * props.design.production.frameFormat.fps,
        ),
        effectDigest: effect.digest,
      },
    },
  };
}

/** Sight lines to one subject, spread evenly over its vertices. */
const SIGHT_LINES: number = 256;

/** Rows of sight lines over the picture; the columns follow its shape. */
const PICTURE_ROWS: number = 18;

function meanOf(values: readonly number[]): number {
  return (
    values.reduce((sum: number, item: number): number => sum + item, 0) /
    values.length
  );
}

function pointInsideBounds(
  point: IAutoMovieVector3,
  bounds: IAutoMovieCompiledShotSource["effects"][number]["bounds"],
): boolean {
  return (
    point.x >= bounds.min.x &&
    point.x <= bounds.max.x &&
    point.y >= bounds.min.y &&
    point.y <= bounds.max.y &&
    point.z >= bounds.min.z &&
    point.z <= bounds.max.z
  );
}

function rayBoundsIntersectionLength(
  origin: IAutoMovieVector3,
  direction: IAutoMovieVector3,
  bounds: IAutoMovieCompiledShotSource["effects"][number]["bounds"],
  maximumDistance: number,
): number {
  const clipped: [number, number] | null = AutoMovieGeometryObservationOperations.clipAxisAlignedInterval(
    ["x", "y", "z"],
    origin,
    direction,
    bounds,
    {
      vector: "direction",
      limit: maximumDistance,
      parallelTolerance: 1e-12,
      parallelEquality: false,
      acceptsTouch: false,
    },
  );
  return clipped === null ? 0 : Math.max(0, clipped[1] - clipped[0]);
}
