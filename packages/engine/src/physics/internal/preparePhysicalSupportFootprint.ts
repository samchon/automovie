import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalanceTypes } from "../AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysicalStanceBalance } from "../AutoMovieEnginePhysicalStanceBalance";
import { AutoMovieEnginePhysics } from "../AutoMovieEnginePhysics";
import type { AutoMovieEngineXpbdBody } from "../AutoMovieEngineXpbdBody";
import { preparePhysicalShapeBounds } from "../../internal/physical-bounds/preparePhysicalShapeBounds";
import { preparePhysicalShapeBoundsLowest } from "../../internal/physical-bounds/preparePhysicalShapeBoundsLowest";

/*
 * Prepare the floor-plane outline of a limb's support patch: its contact carriers'
 * bearing face projected straight down, hull vertices exactly and other shapes
 * by their bounds' corners, the face being the vertices within the foot-lift
 * bound of the patch's lowest. It bounds where the limb can bear whether or not
 * each of its points is touching this step, so a balance command that unloads a
 * point does not shrink the region it is commanded within, while a side or a
 * toe held off the floor does not widen it.
 * Parameter profile: The body's profile.
 * Parameter limb: The support limb; omitted contacts select its own bone.
 * Parameter floor: The floor height, world metres.
 * Returns: The reader of the carriers' poses, the native segments' or fixed
 * world transforms such as the planted pose: the projected points at the floor
 * height, world metres; empty when the limb has no shape.
 */
export function preparePhysicalSupportFootprint(
  profile: IAutoMoviePhysicalProfile,
  limb: IAutoMovieFootfallPattern["limbs"][number],
  floor: number,
): (poses: preparePhysicalSupportFootprint.PoseLookup) => IAutoMovieVector3[] {
  const carriers: readonly string[] = limb.contacts ?? [limb.bone];
  const outlines: ISegmentOutline[] = profile.segments
    .filter((segment: IAutoMoviePhysicalSegment): boolean =>
      carriers.includes(segment.bone),
    )
    .map(
      (segment: IAutoMoviePhysicalSegment): ISegmentOutline => ({
        bone: segment.bone,
        shapes: preparePhysicalSupportFootprint
          .colliders(segment)
          .map(prepareShapePoints),
      }),
    );
  return (
    poses: preparePhysicalSupportFootprint.PoseLookup,
  ): IAutoMovieVector3[] => {
    const points: IAutoMovieVector3[] = [];
    for (const { bone, shapes } of outlines) {
      const pose: IAutoMovieRigidTransform | undefined = poses(bone);
      if (!pose) continue;
      for (const pointsOf of shapes) points.push(...pointsOf(pose));
    }
    // Only the face the patch bears on: its vertices within the foot-lift
    // bound of its lowest (`AutoMovieEnginePhysicalStanceBalance.LIFT`). A rounded or rolled
    // sole and toes held off the floor do not widen where the centre of
    // pressure can go.
    const lowest: number = Math.min(
      ...points.map((point: IAutoMovieVector3): number => point.y),
    );
    return points
      .filter(
        (point: IAutoMovieVector3): boolean =>
          point.y <= lowest + AutoMovieEnginePhysicalStanceBalance.LIFT,
      )
      .map(
        (point: IAutoMovieVector3): IAutoMovieVector3 => ({
          x: point.x,
          y: floor,
          z: point.z,
        }),
      );
  };
}

/*
 * One contact carrier with its colliders' outlines.
 */
interface ISegmentOutline {
  bone: string;
  shapes: ((pose: IAutoMovieRigidTransform) => IAutoMovieVector3[])[];
}

/*
 * Prepare a collider's outline: its vertices at a pose, or a rounded shape's
 * bounds' corners, each at the height the outline is taken at.
 */
function prepareShapePoints(
  shape: IAutoMoviePhysicalShape,
): (pose: IAutoMovieRigidTransform) => IAutoMovieVector3[] {
  const corners: readonly IAutoMovieVector3[] | undefined =
    preparePhysicalSupportFootprint.corners(shape);
  if (corners) {
    const points = corners.map(
      AutoMovieEnginePhysics.preparePhysicalSupportPoint,
    );
    return (pose: IAutoMovieRigidTransform): IAutoMovieVector3[] =>
      points.map((read) => read(pose));
  }
  const bounds: ReturnType<
    typeof preparePhysicalShapeBounds
  > = preparePhysicalShapeBounds(shape);
  return (pose: IAutoMovieRigidTransform): IAutoMovieVector3[] => {
    const { min, max } = bounds(pose);
    return [
      { x: min.x, y: min.y, z: min.z },
      { x: min.x, y: min.y, z: max.z },
      { x: max.x, y: min.y, z: min.z },
      { x: max.x, y: min.y, z: max.z },
    ];
  };
}

/*
 * The support functions of preparePhysicalSupportFootprint.
 */
export namespace preparePhysicalSupportFootprint {
  /*
   * The public pose contracts live on their published owner so public
   * signatures never name this private module.
   */
  export type PoseLookup = AutoMovieEnginePhysicalBalanceTypes.PoseLookup;

  export type PoseSource = AutoMovieEnginePhysicalBalanceTypes.PoseSource;

  /*
   * Complete records and lists of native bodies are admitted at the public
   * boundary.
   */
  export function prepareLookup(
    profile: IAutoMoviePhysicalProfile,
  ): (source: PoseSource) => PoseLookup {
    const indices = segmentIndices(profile);
    return (source: PoseSource): PoseLookup => {
      if (typeof source === "function") return source;
      if (isBodies(source)) return nativePose(indices, source);
      return (bone: string): IAutoMovieRigidTransform | undefined =>
        source[bone];
    };
  }

  export function native(
    profile: IAutoMoviePhysicalProfile,
    segments: readonly AutoMovieEngineXpbdBody[],
  ): PoseLookup {
    return nativePose(segmentIndices(profile), segments);
  }

  /*
   * Prepare whether a limb is grounded: a point of one of its contact carriers'
   * colliders lies within the contact skin of the floor, `LIFT` above it
   * (`AutoMovieEnginePhysicalStanceBalance.LIFT`). A foot rolled onto an edge is grounded; a
   * lifted one is not.
   * Parameter profile: The body's profile.
   * Parameter limb: The support limb; omitted contacts select its own bone.
   * Parameter floor: The floor height, world metres.
   * Returns: The reader of the carriers' poses, the native segments' or fixed
   * world transforms: whether the limb is grounded.
   */
  export function prepareGrounded(
    profile: IAutoMoviePhysicalProfile,
    limb: IAutoMovieFootfallPattern["limbs"][number],
    floor: number,
  ): (poses: PoseLookup) => boolean {
    const carriers: readonly string[] = limb.contacts ?? [limb.bone];
    const limit: number = floor + AutoMovieEnginePhysicalStanceBalance.LIFT;
    const lowest: ISegmentLowest[] = profile.segments
      .filter((segment: IAutoMoviePhysicalSegment): boolean =>
        carriers.includes(segment.bone),
      )
      .map(
        (segment: IAutoMoviePhysicalSegment): ISegmentLowest => ({
          bone: segment.bone,
          shapes: colliders(segment).map(
            (
              shape: IAutoMoviePhysicalShape,
            ): ((pose: IAutoMovieRigidTransform) => number) =>
              preparePhysicalShapeBoundsLowest(
                shape,
              ),
          ),
        }),
      );
    return (poses: PoseLookup): boolean =>
      lowest.some(({ bone, shapes }: ISegmentLowest): boolean => {
        const pose: IAutoMovieRigidTransform | undefined = poses(bone);
        return (
          pose !== undefined &&
          shapes.some(
            (read: (pose: IAutoMovieRigidTransform) => number): boolean =>
              read(pose) <= limit,
          )
        );
      });
  }

  /*
   * Every collider the world binds for a segment: its drawn shapes and its
   * simulation-only contact shapes, such as a foot's sole box, which are what
   * meets the floor.
   * Parameter segment: The profile segment.
   * Returns: The drawn shapes, then the contact shapes.
   */
  export function colliders(
    segment: IAutoMoviePhysicalSegment,
  ): IAutoMoviePhysicalShape[] {
    return [...segment.shapes, ...(segment.contactShapes ?? [])];
  }

  /*
   * A shape's corner vertices in its segment's frame: a hull's points and a
   * box's eight corners exactly; none for a rounded shape.
   * Parameter shape: The shape.
   * Returns: The vertices, metres, or undefined for a rounded shape.
   */
  export function corners(
    shape: IAutoMoviePhysicalShape,
  ): readonly IAutoMovieVector3[] | undefined {
    if (shape.kind === "box" || shape.kind === "hull")
      return AutoMovieEnginePhysics.preparePhysicalShapeGjkSolid(shape)(LOCAL).points;
    return undefined;
  }

  /*
   * One contact carrier with its colliders' lowest heights.
   */
  interface ISegmentLowest {
    bone: string;
    shapes: ((pose: IAutoMovieRigidTransform) => number)[];
  }
}

type ISegmentIndices = Readonly<Record<string, number | undefined>>;

function segmentIndices(profile: IAutoMoviePhysicalProfile): ISegmentIndices {
  const indices: Record<string, number | undefined> = Object.create(null);
  profile.segments.forEach(({ bone }, index): void => {
    indices[bone] ??= index;
  });
  return indices;
}

function nativePose(
  indices: ISegmentIndices,
  segments: readonly AutoMovieEngineXpbdBody[],
): preparePhysicalSupportFootprint.PoseLookup {
  return (bone: string): IAutoMovieRigidTransform | undefined => {
    const body: AutoMovieEngineXpbdBody | undefined =
      segments[indices[bone] ?? -1];
    return body === undefined
      ? undefined
      : { position: body.translation(), rotation: body.rotation() };
  };
}

function isBodies(
  source: Exclude<
    preparePhysicalSupportFootprint.PoseSource,
    preparePhysicalSupportFootprint.PoseLookup
  >,
): source is readonly AutoMovieEngineXpbdBody[] {
  return Array.isArray(source);
}

const LOCAL: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};
