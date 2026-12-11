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

import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";
import type { AutoMovieArchetypeConvexCell } from "../../core/AutoMovieArchetypeConvexCell";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IAutoMovieArchetypeError } from "@automovie/interface";
import { createArchetypeError } from "../seeded-parameters/createArchetypeError";
import { rotateBetweenUnitDirections } from "../articulated-placement/rotateBetweenUnitDirections";
import { equineBreathingDisplay } from "../quadruped-anatomy/equineBreathingDisplay";
import { UP } from "../world-axes/UP";
import type { IQuadrupedFootingGeometry } from "./IQuadrupedFootingGeometry";
import type { IQuadrupedFootingPatch } from "./IQuadrupedFootingPatch";
import type { IQuadrupedFootingPlaneFrame } from "./IQuadrupedFootingPlaneFrame";
import type { IQuadrupedFootingSource } from "./IQuadrupedFootingSource";
import type { IQuadrupedFootingSurface } from "./IQuadrupedFootingSurface";
import type { QuadrupedFootingSolidCheck } from "./QuadrupedFootingSolidCheck";
import type { QuadrupedFootingVerify } from "./QuadrupedFootingVerify";
import { QuadrupedObstacleShape } from "./QuadrupedObstacleShape";
import { coversQuadrupedFootingPlane } from "./coversQuadrupedFootingPlane";
import { displayQuadrupedFootingPart } from "./displayQuadrupedFootingPart";
import { frameQuadrupedFootingPlane } from "./frameQuadrupedFootingPlane";
import { heightQuadrupedFootingPlane } from "./heightQuadrupedFootingPlane";
import { orderedQuadrupedFootingInterval } from "./orderedQuadrupedFootingInterval";
import { prepareQuadrupedFootingClip } from "./prepareQuadrupedFootingClip";
import { prepareQuadrupedFootingOverlap } from "./prepareQuadrupedFootingOverlap";
import { prepareQuadrupedRestFloor } from "./prepareQuadrupedRestFloor";
import { prepareQuadrupedFootingPartFrame } from "./prepareQuadrupedFootingPartFrame";
import { solidQuadrupedFootingClip } from "./solidQuadrupedFootingClip";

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
  const surfaces: IQuadrupedFootingSurface[] = planes.map((plane: AutoMovieArchetypeQuadrupedFooting.IPlane): IQuadrupedFootingSurface => {
    name(plane.id);
    if (!orderedQuadrupedFootingInterval(plane.x) || !orderedQuadrupedFootingInterval(plane.z))
      throw refusal("A support plane needs ordered bounds.", plane.id);
    if (
      plane.yield !== undefined &&
      (plane.yield.depth < 0 || plane.yield.source.length === 0)
    )
      throw refusal(
        "A yielding plane needs a nonnegative depth and its source.",
        plane.id,
      );
    const { normal, frame }: IQuadrupedFootingPlaneFrame = frameQuadrupedFootingPlane(plane);
    return {
      plane,
      normal,
      frame,
      clearance: prepareQuadrupedFootingClip(plane, frame),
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
  const verifyModel: QuadrupedFootingVerify =
    source === undefined ? verify : prepareVerify(source);
  return {
    swingLift: swingLift + deepest,
    poles,
    landing,
    verify: (animal: IQuadrupedFootingGeometry, placement: IAutoMovieTransform): void => {
      if (placement.scale.x !== 1 || placement.scale.y !== 1 || placement.scale.z !== 1)
        throw refusal("Footing needs a rigid world placement.", placement.scale);
      verifyModel(animal, placement);
    },
  };
  function verify(animal: IQuadrupedFootingGeometry, placement: IAutoMovieTransform): void {
    const display: AutoMovieArchetypeQuadruped.IBreathingDisplay | undefined =
      equineBreathingDisplay(animal);
    for (const part of animal.parts)
      verifyPart(part, animal.convexCells, placement, display);
  }

  /**
   * Rig poses preserve part order and geometry. A declared flexible span
   * alone supplies a live cylinder, whose length follows its two anchors.
   */
  function prepareVerify(source: IQuadrupedFootingSource): QuadrupedFootingVerify {
    const display: AutoMovieArchetypeQuadruped.IBreathingDisplay | undefined =
      equineBreathingDisplay(source);
    const flexible: ReadonlySet<string> = new Set(
      source.spans.map(
        (span: IQuadrupedFootingSource["spans"][number]): string => span.id,
      ),
    );
    const checks: readonly QuadrupedFootingVerify[] = source.parts.map(
      (part: IAutoMovieModelPart, index: number): QuadrupedFootingVerify => {
        if (flexible.has(part.id))
          return (animal: IQuadrupedFootingGeometry, placement: IAutoMovieTransform): void =>
            verifyPart(animal.parts[index]!, animal.convexCells, placement, display);
        // A part skin's joint parts are its solids.
        const cells: AutoMovieArchetypeConvexCell.Table = source.convexCells;
        if (displayQuadrupedFootingPart(part, cells, display?.ribcage)) return (): void => undefined;
        if (
          part.geometry.type !== "primitive" &&
          cells.get(part.id)?.geometry !== part.geometry
        )
          throw missingSolid(part.id);
        if (part.geometry.type === "primitive" && part.geometry.shape.type === "plane")
          return (animal: IQuadrupedFootingGeometry): void => {
            if (animal.parts[index]!.transform === null) throw missingSolid(part.id);
          };
        const check: QuadrupedFootingSolidCheck = prepareSolid(part, cells);
        const rigid: ReturnType<typeof prepareQuadrupedFootingPartFrame> =
          prepareQuadrupedFootingPartFrame(part, display);
        return (animal: IQuadrupedFootingGeometry, placement: IAutoMovieTransform): void => {
          const transform: IAutoMovieTransform | null = animal.parts[index]!.transform;
          if (transform === null) throw missingSolid(part.id);
          check(AutoMovieArchetypeFrame.compose(placement, rigid(transform)));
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
    display: AutoMovieArchetypeQuadruped.IBreathingDisplay | undefined,
  ): void {
    // A part skin's joint parts are its solids.
    if (displayQuadrupedFootingPart(part, cells, display?.ribcage)) return;
    if (
      part.transform === null ||
      (part.geometry.type !== "primitive" && cells?.get(part.id)?.geometry !== part.geometry)
    )
      throw missingSolid(part.id);
    if (part.geometry.type === "primitive" && part.geometry.shape.type === "plane") return;
    const rigid: ReturnType<typeof prepareQuadrupedFootingPartFrame> =
      prepareQuadrupedFootingPartFrame(part, display);
    prepareSolid(part, cells)(
      AutoMovieArchetypeFrame.compose(placement, rigid(part.transform)),
    );
  }

  function missingSolid(id: string): IAutoMovieArchetypeError {
    return refusal(
      "Footing needs transformed rigid parts with matching solids.",
      id,
    );
  }

  function prepareSolid(
    part: IAutoMovieModelPart,
    cells: AutoMovieArchetypeConvexCell.Table | undefined,
  ): QuadrupedFootingSolidCheck {
    const lowest: ReturnType<typeof prepareQuadrupedRestFloor> =
      prepareQuadrupedRestFloor(part, cells);
    const solid: AutoMovieEnginePhysicsFaceContactTypes.Shape | undefined =
      solidQuadrupedFootingClip(part, cells);
    const patches: readonly IQuadrupedFootingPatch[] = surfaces.map(
      ({ plane, frame, clearance }: IQuadrupedFootingSurface): IQuadrupedFootingPatch => ({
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
      const overlaps = prepareQuadrupedFootingOverlap(lowest, world);
      const pose: IAutoMovieRigidTransform = {
        position: world.translation,
        rotation: world.rotation,
      };
      const roundoff: number =
          256 * Number.EPSILON *
          Math.max(1, AutoMovieEngineVector3.length(world.translation));
      for (const { plane, frame, clearance, depth } of patches)
          if (
            overlaps(plane) &&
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
      if (!coversQuadrupedFootingPlane(plane, point)) continue;
      const y: number = heightQuadrupedFootingPlane(plane, point.x, point.z);
      if (result !== undefined && y <= result.point.y + result.depth) continue;
      const depth: number = plane.yield?.depth ?? 0;
      result = {
        surface: plane.id,
        depth,
        point: { ...point, y: y - depth },
        normal: { ...normal },
        rotation: AutoMovieEngineQuaternion.multiply(
          rotateBetweenUnitDirections(AutoMovieEngineQuaternion.rotateVector(rotation, UP), normal),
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
  ): IAutoMovieArchetypeError {
    return createArchetypeError({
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
