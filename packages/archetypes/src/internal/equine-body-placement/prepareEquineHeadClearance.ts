import {
  AutoMovieEngineMath,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieCapsuleShape,
  IAutoMovieCylinderShape,
  IAutoMovieModelPart,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

/**
 * Prepare the bar anatomy for the equid's muzzle-reach clearance check.
 *
 * The displayed parts supply the bar identities, dimensions and transforms
 * in model space. Unchanged dimensions reuse the prepared local values. A
 * forelimb bar within bearing distance of the target is an intended surface.
 * Overlap with any other bar refuses, with the head checked before the neck.
 */
export function prepareEquineHeadClearance(
  source: Pick<AutoMovieArchetype, "archetype" | "parts">,
): (posed: Pick<AutoMovieArchetype, "parts">, point: IAutoMovieVector3) => void {
  const archetype: string = source.archetype;
  const head: IBar = prepareBar(source.parts, "head");
  const neck: IBar = prepareBar(source.parts, "neck");
  const forelimbs: readonly IForelimbBar[] = [
    ...AutoMovieArchetypeQuadrupedBody.BONES.leftFore,
    ...AutoMovieArchetypeQuadrupedBody.BONES.rightFore,
  ].map((id: string): IForelimbBar => {
    const bar: IBar = prepareBar(source.parts, id);
    return { ...bar, bearingRadius: bar.radius + BEARING_ALLOWANCE };
  });

  return (
    posed: Pick<AutoMovieArchetype, "parts">,
    point: IAutoMovieVector3,
  ): void => {
    const headAxis: ISegment = bind(head, posed.parts);
    const obstacles: ISegment[] = [];
    for (const bar of forelimbs) {
      const other: ISegment = bind(bar, posed.parts);
      const bearing: number = AutoMovieEngineMath.segmentSegmentDistance(
        point,
        point,
        other.from,
        other.to,
      );
      // The inclusive metre comparison can round differently when squared.
      const bearingRadius: number =
        other.radius === bar.radius
          ? bar.bearingRadius
          : other.radius + BEARING_ALLOWANCE;
      if (bearing <= bearingRadius) continue;
      requireClear(archetype, headAxis, other, point);
      obstacles.push(other);
    }
    if (obstacles.length === 0) return;
    const neckAxis: ISegment = bind(neck, posed.parts);
    for (const other of obstacles)
      requireClear(archetype, neckAxis, other, point);
  };
}

/** Contact allowance at a forelimb's bearing surface, in metres. */
const BEARING_ALLOWANCE: number = 1e-9;

/** A bar's rest slot and dimensions for reuse at matching samples. */
interface IBar {
  id: string;
  index: number;
  height: number;
  half: IAutoMovieVector3;
  radius: number;
}

/** A forelimb bar's bearing bound includes the contact allowance, in metres. */
interface IForelimbBar extends IBar {
  bearingRadius: number;
}

/** A displayed bar's axis and radius, in model-space metres. */
interface ISegment {
  id: string;
  from: IAutoMovieVector3;
  to: IAutoMovieVector3;
  radius: number;
}

/** Resolve the bar's part and local half-axis once. */
function prepareBar(parts: readonly IAutoMovieModelPart[], id: string): IBar {
  const index: number = parts.findIndex(
    (part: IAutoMovieModelPart): boolean => part.id === id,
  );
  const shape: IAutoMovieCapsuleShape | IAutoMovieCylinderShape = barShape(
    parts[index],
    id,
  );
  return {
    id,
    index,
    height: shape.height,
    half: { x: 0, y: shape.height / 2, z: 0 },
    radius: shape.radius,
  };
}

/** Read the capsule or cylinder that supplies an equine bar. */
function barShape(
  part: IAutoMovieModelPart | undefined,
  id: string,
): IAutoMovieCapsuleShape | IAutoMovieCylinderShape {
  const geometry: IAutoMovieModelPart["geometry"] | undefined = part?.geometry;
  if (
    geometry?.type !== "primitive" ||
    (geometry.shape.type !== "capsule" && geometry.shape.type !== "cylinder")
  )
    throw new RangeError(`The quadruped ${id} is not an actual rigid bar`);
  return geometry.shape;
}

/** Read the displayed bar by id, using the rest slot when it still matches. */
function bind(bar: IBar, parts: readonly IAutoMovieModelPart[]): ISegment {
  const slot: IAutoMovieModelPart | undefined = parts[bar.index];
  const part: IAutoMovieModelPart | undefined =
    slot?.id === bar.id
      ? slot
      : parts.find(
          (candidate: IAutoMovieModelPart): boolean => candidate.id === bar.id,
        );
  const shape: IAutoMovieCapsuleShape | IAutoMovieCylinderShape = barShape(
    part,
    bar.id,
  );
  const transform: IAutoMovieTransform = part!.transform!;
  const half: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    transform.rotation,
    shape.height === bar.height
      ? bar.half
      : { x: 0, y: shape.height / 2, z: 0 },
  );
  return {
    id: bar.id,
    from: AutoMovieEngineVector3.subtract(transform.translation, half),
    to: AutoMovieEngineVector3.add(transform.translation, half),
    radius: shape.radius,
  };
}

/** Refuse an axial overlap with a bar that does not bear the target. */
function requireClear(
  archetype: string,
  moving: ISegment,
  other: ISegment,
  point: IAutoMovieVector3,
): void {
  const gap: number =
    AutoMovieEngineMath.segmentSegmentDistance(
      moving.from,
      moving.to,
      other.from,
      other.to,
    ) -
    moving.radius -
    other.radius;
  if (gap < 0)
    throw new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype,
      axis: "target",
      value: point,
      feasible: null,
      reason: `the ${moving.id} reaches the target only through the ${other.id}, by ${-gap} m`,
      fix: "Place the target where the muzzle can reach it clear of the forelimbs.",
    });
}
