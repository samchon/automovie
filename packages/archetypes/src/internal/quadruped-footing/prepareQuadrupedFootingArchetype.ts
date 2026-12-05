import {
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
  type AutoMovieEnginePhysicsFaceContactTypes,
} from "@automovie/engine";
import type {
  IAutoMovieModelPart,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { prepareQuadrupedFootingClip as quadrupedFootingClipPrepare } from "./prepareQuadrupedFootingClip";
import { solidQuadrupedFootingClip as quadrupedFootingClipSolid } from "./solidQuadrupedFootingClip";
import { QuadrupedObstacleShape } from "./QuadrupedObstacleShape";
import { prepareQuadrupedRestFloor as quadrupedRestFloorPrepare } from "./prepareQuadrupedRestFloor";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";

import type { IQuadrupedFootingSource } from "./IQuadrupedFootingSource";
import type { IQuadrupedFootingGeometry } from "./IQuadrupedFootingGeometry";
import type { QuadrupedFootingVerify } from "./QuadrupedFootingVerify";
import type { QuadrupedFootingInterval } from "./QuadrupedFootingInterval";

/** Snapshot the route's requested terrain and make its two independent queries. */
export function prepareQuadrupedFootingArchetype(
  archetype: string,
  scene: AutoMovieArchetypeQuadrupedFooting.IScene | undefined,
  sliding: boolean,
  source?: IQuadrupedFootingSource,
): AutoMovieArchetypeQuadrupedFooting.IPlan | undefined {
  if (scene === undefined) return undefined;
  if (sliding)
    throw refusal(
      "Authored terrain cannot be combined with a level slide stop.",
      scene,
    );
  const { planes, poles = [], swingLift = 0 } = structuredClone(scene);
  if (planes.length === 0 || swingLift < 0)
    throw refusal(
      "The scene needs named support planes and a nonnegative swing lift.",
      scene,
    );
  const names: string[] = [];
  const surfaces: IPrepareSurface[] = planes.map((plane: AutoMovieArchetypeQuadrupedFooting.IPlane) => {
    const { slope, origin, x, z } = plane;
    name(plane.id);
    if (!interval(x) || !interval(z))
      throw refusal("A support plane needs ordered bounds.", plane.id);
    if (
      plane.yield !== undefined &&
      (!["sand", "mud", "bog", "snow"].includes(plane.yield.material) ||
        plane.yield.depth < 0 ||
        plane.yield.source.length <= 0)
    )
      throw refusal(
        "A yielding plane needs a known material, a nonnegative depth and its source.",
        plane.id,
      );
    const normal: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
      x: -slope.x,
      y: 1,
      z: -slope.z,
    });
    const rotation: IAutoMovieQuaternion = turn(normal, UP);
    const frame: IAutoMovieTransform = {
      rotation,
      translation: AutoMovieEngineQuaternion.rotateVector(
        rotation,
        AutoMovieEngineVector3.scale(origin, -1),
      ),
      scale: AutoMovieArchetypeFrame.UNIT,
    };
    return {
      plane,
      normal,
      frame,
      clearance: quadrupedFootingClipPrepare(plane, frame),
    };
  });
  for (const pole of poles) {
    name(pole.id);
    if (
      AutoMovieEngineVector3.distance(pole.from, pole.to) <= 0 ||
      pole.radius <= 0
    )
      throw refusal(
        "A pole needs two distinct world points and a positive radius.",
        pole.id,
      );
  }
  const deepest: number = Math.max(
    0,
    ...surfaces.map(({ plane }): number => plane.yield?.depth ?? 0),
  );
  return {
    swingLift: swingLift + deepest,
    poles,
    landing,
    verify: source === undefined ? verify : prepareVerify(source),
  };
  function verify(animal: IQuadrupedFootingGeometry, placement: IAutoMovieTransform): void {
    for (const part of animal.parts)
      verifyPart(part, animal.convexCells, placement);
  }

  /**
   * Rig poses preserve part order and geometry. A declared flexible span
   * alone supplies a live cylinder, whose length follows its two anchors.
   */
  function prepareVerify(source: IQuadrupedFootingSource): QuadrupedFootingVerify {
    const flexible: ReadonlySet<string> = new Set(
      source.spans.map((span: IQuadrupedFootingSource["spans"][number]): string => span.id),
    );
    const checks: readonly QuadrupedFootingVerify[] = source.parts.map(
      (part: IAutoMovieModelPart, index: number): QuadrupedFootingVerify => {
        if (flexible.has(part.id))
          return (animal: IQuadrupedFootingGeometry, placement: IAutoMovieTransform): void =>
            verifyPart(animal.parts[index]!, animal.convexCells, placement);
        const cells: AutoMovieArchetypeConvexCell.Table = source.convexCells;
        if (
          part.geometry.type !== "primitive" &&
          cells.get(part.id)?.geometry !== part.geometry
        )
          throw missingSolid(part.id);
        if (part.geometry.type === "primitive" && part.geometry.shape.type === "plane")
          return (animal: IQuadrupedFootingGeometry): void => {
            if (animal.parts[index]!.transform === null) throw missingSolid(part.id);
          };
        const check: SolidCheck = prepareSolid(part, cells);
        return (animal: IQuadrupedFootingGeometry, placement: IAutoMovieTransform): void => {
          const transform: IAutoMovieTransform | null = animal.parts[index]!.transform;
          if (transform === null) throw missingSolid(part.id);
          check(AutoMovieArchetypeFrame.compose(placement, transform));
        };
      },
    );
    return (animal: IQuadrupedFootingGeometry, placement: IAutoMovieTransform): void => {
      for (const check of checks) check(animal, placement);
    };
  }

  function verifyPart(
    part: IAutoMovieModelPart,
    cells: AutoMovieArchetypeConvexCell.Table | undefined,
    placement: IAutoMovieTransform,
  ): void {
    if (
      part.transform === null ||
      (part.geometry.type !== "primitive" && cells?.get(part.id)?.geometry !== part.geometry)
    )
      throw missingSolid(part.id);
    if (part.geometry.type === "primitive" && part.geometry.shape.type === "plane") return;
    prepareSolid(part, cells)(
      AutoMovieArchetypeFrame.compose(placement, part.transform),
    );
  }

  function missingSolid(id: string): AutoMovieArchetypeRefusal {
    return refusal(
      "Footing needs transformed rigid parts with matching solids.",
      id,
    );
  }

  function prepareSolid(
    part: IAutoMovieModelPart,
    cells: AutoMovieArchetypeConvexCell.Table | undefined,
  ): SolidCheck {
    const lowest: ReturnType<typeof quadrupedRestFloorPrepare> =
      quadrupedRestFloorPrepare(part, cells);
    const solid: AutoMovieEnginePhysicsFaceContactTypes.Shape | undefined =
      quadrupedFootingClipSolid(part, cells);
    const patches: readonly IPatch[] = surfaces.map(
      ({ plane, frame, clearance }: IPrepareSurface): IPatch => ({
        plane,
        frame,
        clearance: clearance(solid),
        depth: plane.yield?.depth ?? 0,
      }),
    );
    const distanceAt: ((pose: IAutoMovieRigidTransform) => AutoMovieEnginePhysics.ISegmentDistance) | undefined =
      poles.length === 0
        ? undefined
        : AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(
            QuadrupedObstacleShape(part, cells),
          );
    return (world: IAutoMovieTransform): void => {
      const [minX, maxX, minZ, maxZ]: number[] = SIDE_FRAMES.map(
        (frame: IAutoMovieTransform): number =>
          lowest(AutoMovieArchetypeFrame.compose(frame, world)),
      );
      const pose: IAutoMovieRigidTransform = {
        position: world.translation,
        rotation: world.rotation,
      };
      const roundoff: number =
          256 * Number.EPSILON *
          Math.max(1, AutoMovieEngineVector3.length(world.translation));
      for (const { plane, frame, clearance, depth } of patches)
          if (
            minX! < plane.x[1] &&
            -maxX! > plane.x[0] &&
            minZ! < plane.z[1] &&
            -maxZ! > plane.z[0] &&
            lowest(AutoMovieArchetypeFrame.compose(frame, world)) < -depth - roundoff &&
            clearance(pose) < -depth - roundoff
          )
            throw refusal(
              `Actual ${part.id} enters named surface ${plane.id}.`,
              plane.id,
            );
      const distance: AutoMovieEnginePhysics.ISegmentDistance | undefined =
          distanceAt?.(pose);
      if (distance !== undefined)
          for (const pole of poles)
            if (distance(pole.from, pole.to) < pole.radius - roundoff)
              throw refusal(
                `Actual ${part.id} intersects the clearance of ${pole.id}.`,
                pole.id,
              );
    };
  }
  /**
   * Give each terrain component one stable public diagnostic identity.
   */
  function name(id: string): void {
    if (id.length === 0 || names.includes(id))
      throw refusal("Terrain names must be nonempty and unique.", id);
    names.push(id);
  }

  /**
   * Choose the topmost real patch below the footprint and orient the carried
   * axes.
   */
  function landing(
    point: IAutoMovieVector3,
    rotation: IAutoMovieQuaternion,
  ): AutoMovieArchetypeQuadrupedFooting.ILanding {
    let result: AutoMovieArchetypeQuadrupedFooting.ILanding | undefined;
    for (const { plane, normal } of surfaces) {
      if (
        point.x < plane.x[0] ||
        point.x >= plane.x[1] ||
        point.z < plane.z[0] ||
        point.z >= plane.z[1]
      )
        continue;
      const y: number =
        plane.origin.y +
        (point.x - plane.origin.x) * plane.slope.x +
        (point.z - plane.origin.z) * plane.slope.z;
      if (result !== undefined && y <= result.point.y + result.depth)
        continue;
      const depth: number = plane.yield?.depth ?? 0;
      result = {
        surface: plane.id,
        depth,
        point: { ...point, y: y - depth },
        normal: { ...normal },
        rotation: AutoMovieEngineQuaternion.multiply(
          turn(AutoMovieEngineQuaternion.rotateVector(rotation, UP), normal),
          rotation,
        ),
      };
    }
    if (result === undefined)
      throw refusal("No authored surface covers this hoof landing.", point);
    return result;
  }

  /**
   * Carry the route's author-facing typed refusal contract.
   */
  function refusal(
    reason: string,
    value: unknown,
  ): AutoMovieArchetypeRefusal {
    return new AutoMovieArchetypeRefusal({
      kind: "parameter",
      archetype,
      axis: "footing",
      value,
      feasible: null,
      reason,
      fix: "Supply reachable named surfaces and clear the authored obstacles.",
    });
  }
}

interface IPrepareSurface {
  plane: AutoMovieArchetypeQuadrupedFooting.IPlane;
  normal: IAutoMovieVector3;
  frame: IAutoMovieTransform;
  clearance: ReturnType<typeof quadrupedFootingClipPrepare>;
}

interface IPatch {
  plane: AutoMovieArchetypeQuadrupedFooting.IPlane;
  frame: IAutoMovieTransform;
  clearance: (pose: IAutoMovieRigidTransform) => number;
  depth: number;
}

type SolidCheck = (world: IAutoMovieTransform) => void;

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

const SIDE_FRAMES: readonly IAutoMovieTransform[] = [
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90),
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(-90),
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(-90),
  AutoMovieEngineQuaternion.prepareAxisAngle({ x: 1, y: 0, z: 0 })(90),
].map((rotation: IAutoMovieQuaternion): IAutoMovieTransform => ({
  rotation,
  translation: { x: 0, y: 0, z: 0 },
  scale: AutoMovieArchetypeFrame.UNIT,
}));

/**
 * Admit an explicit half-open world patch interval.
 */
function interval(span: QuadrupedFootingInterval): boolean {
  return span[0] < span[1];
}

/**
 * Turn the admitted unit surface normal to another unit up vector.
 */
function turn(
  from: IAutoMovieVector3,
  to: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(from, to);
  const magnitude: number = AutoMovieEngineVector3.length(axis);
  return AutoMovieEngineQuaternion.prepareAxisAngle(axis)(
    (Math.atan2(magnitude, AutoMovieEngineVector3.dot(from, to)) * 180) /
      Math.PI,
  );
}
