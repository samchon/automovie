import {
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanColliders,
  IAutoMovieMotionHumanPartKeepClear,
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapePairContact,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanClearanceFramed } from "../../pose-clearance/IHumanClearanceFramed";
import type { IHumanClearanceFramedReader } from "../../pose-clearance/IHumanClearanceFramedReader";
import { prepareHumanClearanceSubjectsFramed } from "../../pose-clearance/prepareHumanClearanceSubjectsFramed";
import { prepareReferenceFrameAt } from "../../reference-frames/prepareReferenceFrameAt";
import type { IMotionGroupMember } from "./IMotionGroupMember";
import type { IMotionGroupTerm } from "./IMotionGroupTerm";

/**
 * Read the closest points between some of a body's shapes and what they pass.
 *
 * A surface is the half space behind its frame's +Y, whose closest point of a
 * convex shape is the shape's support point into it (Gilbert, Johnson and
 * Keerthi 1988). A measured opening is the half space under its lintel. The
 * solids of a thing, and of what holds an opening, are measured pair by pair
 * with Core's GJK and EPA, as TrajOpt measures every pair of link and obstacle
 * (`CollisionEvaluator::CalcCollisions`, tesseract-robotics/trajopt 23335de0,
 * `trajopt/src/collision_terms.cpp`).
 *
 * @param context The performer and the scene.
 * @param bones The bones whose shapes are measured.
 * @param obstacle What they pass.
 * @returns At an action second, the reader of every pair's closest points with
 *   the body placed as the group's first member.
 */
export function prepareKeepClearContacts(
  context: IAutoMovieMotionHumanActionContext,
  bones: readonly AutoMovieHumanoidBone[],
  obstacle: IAutoMovieMotionHumanPartKeepClear<string>["props"]["obstacle"],
): (
  t: number,
) => IAutoMovieResult<ReadContacts, IAutoMovieMotionError, null> {
  const parts: readonly IPart[] = context.body.colliders.segments
    .filter(({ bone }: IAutoMovieMotionHumanColliders.ISegment): boolean =>
      (bones as readonly string[]).includes(bone),
    )
    .flatMap(
      ({
        bone,
        offset,
        rotation,
        shapes,
      }: IAutoMovieMotionHumanColliders.ISegment): IPart[] =>
        shapes.map(
          (shape: IAutoMoviePhysicalShape): IPart => ({
            bone: bone as AutoMovieHumanoidBone,
            offset: { position: offset, rotation },
            shape,
          }),
        ),
    );
  if (obstacle.type === "opening") {
    const { at, height } = obstacle.opening;
    const read: ReadContacts = prepareSurfaceContacts(parts)(
      { x: at.x, y: at.y + height, z: at.z },
      { x: 0, y: -1, z: 0 },
    );
    return (): IAutoMovieResult.ISuccess<
      ReadContacts,
      IAutoMovieMotionError
    > => ({ success: true, value: read });
  }
  if (obstacle.type === "surface") {
    const frame: ReturnType<typeof prepareReferenceFrameAt> =
      prepareReferenceFrameAt(context, { target: obstacle.frame });
    const against: ReturnType<typeof prepareSurfaceContacts> =
      prepareSurfaceContacts(parts);
    return (
      t: number,
    ): IAutoMovieResult<ReadContacts, IAutoMovieMotionError, null> => {
      const read: ReturnType<typeof frame> = frame(t);
      return read.success
        ? {
            ...read,
            value: against(
              read.value.position,
              AutoMovieCoreQuaternion.rotateVector(read.value.rotation, {
                x: 0,
                y: 1,
                z: 0,
              }),
            ),
          }
        : read;
    };
  }
  const solids: IHumanClearanceFramedReader =
    prepareHumanClearanceSubjectsFramed(context, {
      type: "entity",
      entity: obstacle.entity,
    });
  const against: ReturnType<typeof prepareSolidContacts> =
    prepareSolidContacts(parts);
  return (
    t: number,
  ): IAutoMovieResult<ReadContacts, IAutoMovieMotionError, null> => {
    const read: ReturnType<typeof solids.read> = solids.read(
      context.offset + t,
    );
    return read.success
      ? { ...read, value: against(read.value) }
      : { ...read, value: null };
  };
}

/** Measure the parts against the half space a surface bounds. */
function prepareSurfaceContacts(
  parts: readonly IPart[],
): (origin: IAutoMovieVector3, normal: IAutoMovieVector3) => ReadContacts {
  const supports = parts.map(
    ({
      shape,
    }: IPart): ReturnType<
      typeof AutoMovieCorePhysics.preparePhysicalShapeSupport
    > => AutoMovieCorePhysics.preparePhysicalShapeSupport(shape),
  );
  return (
    origin: IAutoMovieVector3,
    normal: IAutoMovieVector3,
  ): ReadContacts => {
    const into: IAutoMovieVector3 = AutoMovieCoreVector3.scale(normal, -1);
    return (
      placement: IMotionGroupMember.IPlacement,
    ): readonly IMotionGroupTerm.IContact[] =>
      parts.map((part: IPart, i: number): IMotionGroupTerm.IContact => {
        const point: IAutoMovieVector3 = supports[i]!(
          placePart(placement, part),
          into,
        );
        return {
          distance: AutoMovieCoreVector3.dot(
            AutoMovieCoreVector3.subtract(point, origin),
            normal,
          ),
          normal: into,
          points: [{ member: 0, link: part.bone, point }, null],
        };
      });
  };
}

/** Measure the parts against a thing's solids. */
function prepareSolidContacts(
  parts: readonly IPart[],
): (solids: readonly IHumanClearanceFramed[]) => ReadContacts {
  // A thing's shapes keep their identity while it moves, so each pair finds its
  // measure once for the whole passage and holds it, as Bullet's overlapping
  // pair holds the algorithm the dispatcher found for it on first contact
  // (bulletphysics/bullet3, zlib, `btCollisionDispatcher.cpp`
  // `defaultNearCallback`: `if (!collisionPair.m_algorithm)
  // collisionPair.m_algorithm = dispatcher.findAlgorithm(...)`).
  const prepared: readonly Map<IAutoMoviePhysicalShape, MeasurePair>[] =
    parts.map((): Map<IAutoMoviePhysicalShape, MeasurePair> => new Map());
  return (solids: readonly IHumanClearanceFramed[]): ReadContacts => {
    const pairs: readonly IPair[] = parts.flatMap(
      (part: IPart, i: number): IPair[] =>
        solids.flatMap(
          ({ pose, shapes }: IHumanClearanceFramed): IPair[] =>
            shapes.map((shape: IAutoMoviePhysicalShape): IPair => {
              const measure: MeasurePair =
                prepared[i]!.get(shape) ??
                AutoMovieCorePhysics.prepareShapePairContact(part.shape, shape);
              prepared[i]!.set(shape, measure);
              return { part, pose, measure };
            }),
        ),
    );
    return (
      placement: IMotionGroupMember.IPlacement,
    ): readonly IMotionGroupTerm.IContact[] =>
      pairs.map(({ part, pose, measure }: IPair): IMotionGroupTerm.IContact => {
        const {
          distance,
          normal,
          pointA,
        }: IAutoMoviePhysicalShapePairContact = measure(
          placePart(placement, part),
          pose,
        );
        return {
          distance,
          normal,
          points: [{ member: 0, link: part.bone, point: pointA }, null],
        };
      });
  };
}

/** The world frame a part's shape is placed in. */
function placePart(
  placement: IMotionGroupMember.IPlacement,
  { bone, offset }: IPart,
): IAutoMovieRigidTransform {
  return AutoMovieCoreRigidTransform.prepareCompose(placement.frame(bone))(
    offset,
  );
}

/** Every pair's closest points with the body placed. */
type ReadContacts = (
  placement: IMotionGroupMember.IPlacement,
) => readonly IMotionGroupTerm.IContact[];

type MeasurePair = ReturnType<
  typeof AutoMovieCorePhysics.prepareShapePairContact
>;

/** A shape fixed to a bone. */
interface IPart {
  readonly bone: AutoMovieHumanoidBone;
  readonly offset: IAutoMovieRigidTransform;
  readonly shape: IAutoMoviePhysicalShape;
}

/** A part and one solid of the thing at a second. */
interface IPair {
  readonly part: IPart;
  readonly pose: IAutoMovieRigidTransform;
  readonly measure: MeasurePair;
}
