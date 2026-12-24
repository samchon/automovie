import { AutoMovieGeometryPopulationFormation, AutoMovieGeometryResultOperations } from "@automovie/geometry";
import { prepareResolveCameraAt } from "./camera-moves/prepareResolveCameraAt";
import { placeTransformedPoint } from "./film-shared/placeTransformedPoint";
import { projectToNdc } from "./camera-projection/projectToNdc";
import { preparePerspectiveFrustumSphere } from "./camera-projection/preparePerspectiveFrustumSphere";
import { resolveDeliveryCrop } from "./camera-projection/resolveDeliveryCrop";
import {
  IAutoMovieCompiledShotSource,
  IAutoMovieGeometryResult,
  IAutoMovieVector3,
  type IAutoMovieDeliveryCrop,
  type IAutoMovieFormationBounds,
  type IAutoMovieFormationLodSelection,
  type IAutoMovieFormationSlotPlacement,
  type IAutoMovieGeometryActorReader,
  type IAutoMovieGeometryError,
  type IAutoMovieGeometryMeasurementInput,
  type IAutoMovieGeometryQueryFormation,
  type IAutoMovieProjectToNdc,
  type IAutoMovieReadGeometryGround,
  type IAutoMovieResolvedCamera,
  type IAutoMovieResult,
  type IAutoMovieSampledFormationMotion,
  type IAutoMovieTransform,
} from "@automovie/interface";

import { createGeometryActorReader } from "./createGeometryActorReader";
import { prepareGeometryGround } from "./prepareGeometryGround";

/**
 * Measure one materialized formation at shot-local seconds: the ground under
 * every member, bounds, route clearance and analytic chunk/hero visibility and
 * level of detail.
 *
 * `representativeSlots` counts the members the ground was measured for, which
 * is every member present at that time. `groundViolations` counts those over no
 * ground, over ground nobody may stand on, or away from the height of the
 * surface nearest to them by more than the asked tolerance. `largestGroundGap`
 * is the largest such distance in metres and `largestGroundGapSlot` its member;
 * both are left out when no member stands over any ground.
 *
 * `visible:<name>` counts the anonymous members in view at each declared level
 * of detail. Without a declared level there is no such count, which a warning
 * tells, and everything else is measured. `minimumProjectedPixels` and `maximumProjectedPixels` are the least and
 * the greatest size of a member over the chunks that are in view or have their
 * centre in front of the camera, and are left out when there is no such chunk.
 *
 * `routeClearance` is what the narrowest route leaves beside the members,
 * measured across their heading from member origin to member origin. Without a
 * route there is nothing to clear and it is left out; `routeCount` tells which.
 */
export function measureGeometryFormation(
  props: IAutoMovieGeometryMeasurementInput,
  request: IAutoMovieGeometryQueryFormation,
): IAutoMovieResult<IAutoMovieGeometryResult, IAutoMovieGeometryError, null> {
  const reader: IAutoMovieGeometryActorReader = createGeometryActorReader(
    props.compiled,
  );
  const shots: ReadonlyMap<string, IAutoMovieCompiledShotSource> =
    props.compiled;

  const formation: ReturnType<typeof props.design.formations.get> =
    props.design.formations.get(request.formation);

  if (formation === undefined)
    return AutoMovieGeometryResultOperations.refuseGeometry("measurement",
      `Formation "${request.formation}" does not exist. Inspect current formation ids.`,
      { path: "$input.request.formation", value: request.formation },
    );

  const participatingShots: string[] = [...props.design.shots]
    .filter(
      ([, contract]: [
        string,
        NonNullable<ReturnType<typeof props.design.shots.get>>,
      ]): boolean =>
        contract.participants.some(
          (participant: (typeof contract.participants)[number]): boolean =>
            participant.kind === "formation" &&
            participant.id === request.formation,
        ),
    )
    .map(
      ([id]: [
        string,
        NonNullable<ReturnType<typeof props.design.shots.get>>,
      ]): string => id,
    );

  const runtimes: IAutoMovieCompiledShotSource["formations"] =
    participatingShots.flatMap(
      (id: string): IAutoMovieCompiledShotSource["formations"] => {
        const runtime:
          | IAutoMovieCompiledShotSource["formations"][number]
          | undefined = shots
          .get(id)
          ?.formations.find(
            (
              candidate: IAutoMovieCompiledShotSource["formations"][number],
            ): boolean => candidate.id === formation.id,
          );
        return runtime === undefined ? [] : [runtime];
      },
    );

  const firstParticipatingShot: string | undefined = participatingShots[0];

  if (
    firstParticipatingShot === undefined ||
    runtimes.length !== participatingShots.length ||
    runtimes.some(
      (runtime: IAutoMovieCompiledShotSource["formations"][number]): boolean =>
        runtime.count !== formation.count ||
        runtime.digest !== runtimes[0]!.digest ||
        runtime.chunks.length === 0,
    )
  )
    return AutoMovieGeometryResultOperations.refuseGeometry("measurement",
      `Formation "${request.formation}" is not fully materialized in every current participating shot. Recompile its source and builder-owned slots.`,
      { path: "$input.request.formation", value: request.formation },
    );

  const runtime: IAutoMovieCompiledShotSource["formations"][number] =
    runtimes[0]!;

  if (
    request.shot !== undefined &&
    participatingShots.includes(request.shot) === false
  )
    return AutoMovieGeometryResultOperations.refuseGeometry("measurement",
      `Shot "${request.shot}" does not participate in formation "${request.formation}". Select one of ${participatingShots.join(", ")}.`,
      { path: "$input.request.shot", value: request.shot },
    );

  if (request.shot === undefined && participatingShots.length > 1)
    return AutoMovieGeometryResultOperations.refuseGeometry("measurement",
      `Formation "${request.formation}" appears in several shots (${participatingShots.join(", ")}). Name the shot to measure.`,
      { path: "$input.request.shot", value: null },
    );

  const selectedShot: string = request.shot ?? firstParticipatingShot;

  const compiled: IAutoMovieCompiledShotSource = shots.get(selectedShot)!;

  const sampledTime: number = request.time ?? 0;

  if (sampledTime < 0 || sampledTime > compiled.shot.duration)
    return AutoMovieGeometryResultOperations.refuseGeometry("measurement",
      `Formation sample time ${sampledTime} is outside current shot "${selectedShot}". Choose a time from 0 through ${compiled.shot.duration}.`,
      { path: "$input.request.time", value: sampledTime },
    );

  const tolerance: number = request.tolerance ?? 0;

  if (!(tolerance >= 0))
    return AutoMovieGeometryResultOperations.refuseGeometry("measurement",
      `Formation ground tolerance ${tolerance} is invalid. Choose a distance of zero or more metres.`,
      { path: "$input.request.tolerance", value: tolerance },
    );

  const sampledMotion: IAutoMovieSampledFormationMotion =
    AutoMovieGeometryPopulationFormation.prepareSampleFormationMotion(
      compiled.formationMotions,
      formation.id,
    )(sampledTime);

  const slots: number[] = runtime.chunks.flatMap(
    (chunk: (typeof runtime.chunks)[number]): number[] =>
      Array.from(
        { length: chunk.count },
        (_: unknown, index: number): number => chunk.start + index,
      ),
  );

  // A member the shot has taken out of this unit is standing nowhere, so
  // reporting it as a unit standing over a void would be a lie about a
  // member nobody can see. A member displaced by its own cue is reported
  // where its cue really put it, which is the same reason.
  const readGround: ReturnType<typeof prepareGeometryGround> =
    prepareGeometryGround(props.design.world);
  const placeSlot = AutoMovieGeometryPopulationFormation.preparePlaceFormationSlot(
    runtime.anchor,
    runtime.facingDeg,
  )(sampledMotion);
  const slotPosition = AutoMovieGeometryPopulationFormation.prepareFormationSlotPosition(
    runtime,
  );
  const sampleSlot = AutoMovieGeometryPopulationFormation.prepareSampleFormationSlotMotions(
    compiled.formationSlotMotions,
    formation.id,
    slots,
  );
  const heading: number =
    ((runtime.facingDeg + sampledMotion.facingOffsetDeg) * Math.PI) / 180;
  const acrossX: number = Math.cos(heading);
  const acrossZ: number = -Math.sin(heading);
  let measuredMembers: number = 0;
  let groundViolations: number = 0;
  let largestGroundGap: number = -1;
  let largestGroundGapSlot: number = -1;
  let leftmost: number = Number.POSITIVE_INFINITY;
  let rightmost: number = Number.NEGATIVE_INFINITY;
  for (const slot of slots) {
    const placed: IAutoMovieFormationSlotPlacement = placeSlot({
      position: slotPosition(slot),
      facingDeg: runtime.facingDeg,
      member: sampleSlot(slot)(sampledTime),
    });
    if (placed.present === false) continue;
    ++measuredMembers;
    const { x, y, z } = placed.position;
    const across: number = x * acrossX + z * acrossZ;
    leftmost = Math.min(leftmost, across);
    rightmost = Math.max(rightmost, across);
    const sample: IAutoMovieReadGeometryGround.IResult = readGround(
      placed.position,
      y,
    );
    if (sample.surface === null) {
      ++groundViolations;
      continue;
    }
    const gap: number = Math.abs(sample.height - y);
    if (gap > largestGroundGap) {
      largestGroundGap = gap;
      largestGroundGapSlot = slot;
    }
    // The rounding of the member's own coordinates is never a violation.
    const rounding: number =
      4096 *
      Number.EPSILON *
      Math.max(1, Math.abs(x), Math.abs(y), Math.abs(z));
    if (sample.walkable === false || gap > Math.max(rounding, tolerance)) ++groundViolations;
  }

  const bounds: IAutoMovieFormationBounds = AutoMovieGeometryPopulationFormation.prepareTransformFormationBounds(
    runtime.bounds,
    runtime.anchor,
    runtime.facingDeg,
  )(sampledMotion);

  const transformPoint = AutoMovieGeometryPopulationFormation.prepareTransformFormationPoints(
    runtime.anchor,
    runtime.facingDeg,
  )(sampledMotion);
  const centroid: IAutoMovieVector3 = transformPoint(runtime.centroid);

  const width: number = bounds.max.x - bounds.min.x;

  const depth: number = bounds.max.z - bounds.min.z;

  // No world design is no route to clear, as it is no ground to stand on.
  const routes: NonNullable<
    IAutoMovieGeometryMeasurementInput["design"]["world"]
  >["routes"] = props.design.world?.routes ?? [];

  const memberWidth: number =
    measuredMembers === 0 ? 0 : rightmost - leftmost;
  const routeClearance: number = routes.reduce(
    (clearance: number, route: (typeof routes)[number]): number =>
      Math.min(clearance, route.width - memberWidth),
    Number.POSITIVE_INFINITY,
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
      `Shot "${selectedShot}" has no current compiled camera "${compiled.shot.camera}".`,
      { path: "$input.request.shot", value: selectedShot },
    );

  const resolvedCamera: IAutoMovieResolvedCamera = prepareResolveCameraAt(
    camera.transform,
    compiled.shot.cameraMotion,
    camera.id,
  )(request.time ?? 0);

  const halfY: number = Math.tan((camera.fovY * Math.PI) / 360);

  const production: IAutoMovieGeometryMeasurementInput["design"]["production"] =
    props.design.production;

  if (production === null)
    return AutoMovieGeometryResultOperations.refuseGeometry("measurement",
      "Formation measurement requires current production frame format. Restore production design and compile.",
      { path: "$input.design.production", value: null },
    );

  const aspect: number =
    production.frameFormat.width / production.frameFormat.height;

  const crop: IAutoMovieDeliveryCrop = resolveDeliveryCrop(
    production.frameFormat.crop,
  );
  const sphereVisible =
    preparePerspectiveFrustumSphere({
      camera: resolvedCamera,
      near: camera.near,
      far: camera.far,
      halfY,
      aspect,
      crop,
    });

  const chunkMeasurements: IMeasureGeometryFormationChunkMeasurement[] =
    runtime.chunks.map(
      (
        chunk: (typeof runtime.chunks)[number],
      ): IMeasureGeometryFormationChunkMeasurement => {
        const center: IAutoMovieVector3 = transformPoint(chunk.centroid);
        const transformedBounds: IAutoMovieFormationBounds =
          AutoMovieGeometryPopulationFormation.prepareTransformFormationBounds(
            chunk.bounds,
            runtime.anchor,
            runtime.facingDeg,
          )(sampledMotion);
        const radius: number =
          Math.hypot(
            Math.max(
              Math.abs(transformedBounds.min.x - center.x),
              Math.abs(transformedBounds.max.x - center.x),
            ),
            Math.max(
              Math.abs(transformedBounds.min.y - center.y),
              Math.abs(transformedBounds.max.y - center.y),
            ),
            Math.max(
              Math.abs(transformedBounds.min.z - center.z),
              Math.abs(transformedBounds.max.z - center.z),
            ),
          ) + runtime.projectionRadius;
        const distance: number = Math.hypot(
          center.x - resolvedCamera.position.x,
          center.y - resolvedCamera.position.y,
          center.z - resolvedCamera.position.z,
        );
        const projection: IAutoMovieProjectToNdc.IResult = projectToNdc(
          resolvedCamera,
          center,
          halfY,
          aspect,
          crop,
        );
        const projectedPixels: number =
          (runtime.projectionRadius * production.frameFormat.height) /
          (halfY *
            Math.max(camera.near, projection.depth) *
            (crop.bottom - crop.top));
        return {
          distance,
          projectedPixels,
          inFront: projection.depth >= camera.near,
          visible: sphereVisible(center, radius),
        };
      },
    );

  const visible: Map<string, number> = new Map(
    runtime.lod.map(({ tier }): [string, number] => [tier, 0]),
  );
  let nearestDistance: number = Number.POSITIVE_INFINITY;
  let farthestDistance: number = Number.NEGATIVE_INFINITY;
  let minimumProjectedPixels: number = Number.POSITIVE_INFINITY;
  let maximumProjectedPixels: number = Number.NEGATIVE_INFINITY;
  let culled: number = 0;

  runtime.chunks.forEach(
    (chunk: (typeof runtime.chunks)[number], index: number): void => {
      const measurement: (typeof chunkMeasurements)[number] =
        chunkMeasurements[index]!;
      nearestDistance = Math.min(nearestDistance, measurement.distance);
      farthestDistance = Math.max(farthestDistance, measurement.distance);
      if (measurement.visible || measurement.inFront) {
        minimumProjectedPixels = Math.min(
          minimumProjectedPixels,
          measurement.projectedPixels,
        );
        maximumProjectedPixels = Math.max(
          maximumProjectedPixels,
          measurement.projectedPixels,
        );
      }
      if (measurement.visible === false) {
        culled += chunk.anonymousCount;
        return;
      }
      if (runtime.lod.length === 0) return;
      const lod: IAutoMovieFormationLodSelection["lod"] =
        AutoMovieGeometryPopulationFormation.selectFormationLod({
          lod: runtime.lod,
          projectedPixels: measurement.projectedPixels,
          previous: null,
        }).lod;
      visible.set(lod.tier, visible.get(lod.tier)! + chunk.anonymousCount);
    },
  );

  let heroVisible: number = 0;
  for (const hero of runtime.heroes) {
    const node:
        | IAutoMovieCompiledShotSource["scene"]["nodes"][number]
        | undefined = compiled.scene.nodes.find(
        (
          candidate: IAutoMovieCompiledShotSource["scene"]["nodes"][number],
        ): boolean => candidate.id === hero.actor,
      );
    if (node === undefined) continue;
    const found = reader.find(hero.actor, compiled.shot.id);
    if (!found.success) return found;
    const sampled = reader.prepareSpatial(found.value)(sampledTime);
    if (!sampled.success) return sampled;
    const source = sampled.value;
    const formed: IAutoMovieTransform = AutoMovieGeometryPopulationFormation.prepareComposeFormationHeroTransform(
        hero.transform,
        runtime.anchor,
        runtime.facingDeg,
      )(source.nodeTransform, sampledMotion);
    const point: IAutoMovieVector3 =
        source.poseRoot === null
          ? formed.translation
          : placeTransformedPoint(
              formed,
              source.poseRoot.translation,
            );
    const projectionRadius: number =
        runtime.projectionRadius *
        Math.max(
          Math.abs(formed.scale.x),
          Math.abs(formed.scale.y),
          Math.abs(formed.scale.z),
        );
    if (sphereVisible(point, projectionRadius)) heroVisible++;
  }

  const warnings: readonly IAutoMovieGeometryError[] = runtime.lod.length !== 0
    ? []
    : AutoMovieGeometryResultOperations.refuseGeometry("measurement",
        `Formation "${request.formation}" has no level of detail, so its members in view belong to none.`,
        {
          path: `$input.compiled[${JSON.stringify(selectedShot)}].formations[${JSON.stringify(formation.id)}].lod`,
          value: runtime.lod,
          expected: "At least one level of detail",
          fix: "Give the model of the formation a level of detail and compile again.",
        },
      ).errors.map((finding: IAutoMovieGeometryError): IAutoMovieGeometryError => ({ ...finding, severity: "warning" }));

  return {
    success: true,
    ...(warnings.length === 0 ? {} : { warnings }),
    value: {
      kind: "measurement",
      values: {
        designCount: formation.count,
        materializedCount: runtime.count,
        anonymousCount: runtime.anonymousCount,
        heroCount: runtime.heroes.length,
        chunkCount: runtime.chunks.length,
        participatingShots: participatingShots.length,
        width,
        depth,
        centroidX: centroid.x,
        centroidY: centroid.y,
        centroidZ: centroid.z,
        facingDeg: formation.facingDeg,
        sampledTime,
        motionOffsetX: sampledMotion.translation.x,
        motionOffsetY: sampledMotion.translation.y,
        motionOffsetZ: sampledMotion.translation.z,
        motionFacingOffsetDeg: sampledMotion.facingOffsetDeg,
        lateralSpacingScale: sampledMotion.spacingScale.lateral,
        depthSpacingScale: sampledMotion.spacingScale.depth,
        routeCount: routes.length,
        ...(routes.length === 0 ? {} : { routeClearance }),
        representativeSlots: measuredMembers,
        groundViolations,
        ...(largestGroundGapSlot === -1
          ? {}
          : { largestGroundGap, largestGroundGapSlot }),
        nearestDistance,
        farthestDistance,
        ...(minimumProjectedPixels === Number.POSITIVE_INFINITY
          ? {}
          : { minimumProjectedPixels, maximumProjectedPixels }),
        heroVisible,
        ...Object.fromEntries(
          [...visible].map(([tier, count]): [string, number] => [`visible:${tier}`, count]),
        ),
        culled,
        compiledDigest: runtime.digest,
        state: "compiled",
      },
    },
  };
}

interface IMeasureGeometryFormationChunkMeasurement {
  distance: number;
  projectedPixels: number;
  /** Whether the centre of the chunk lies at or beyond the near limit. */
  inFront: boolean;
  visible: boolean;
}
