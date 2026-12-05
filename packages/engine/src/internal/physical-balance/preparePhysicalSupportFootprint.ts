import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysicalStanceBalance } from "../../physics/AutoMovieEnginePhysicalStanceBalance";
import { AutoMovieEnginePhysics } from "../../physics/AutoMovieEnginePhysics";
import { preparePhysicalShapeBounds } from "../physical-bounds/preparePhysicalShapeBounds";
import { collectPhysicalSupportColliders } from "./collectPhysicalSupportColliders";
import { readPhysicalColliderCorners } from "./readPhysicalColliderCorners";

/**
 * Prepare the floor-plane outline of a limb's support patch.
 *
 * The contact carriers' bearing face is projected straight down: hull and box
 * vertices exactly, other shapes by their bounds' corners, the face being the
 * vertices within the foot-lift bound of the patch's lowest. It bounds where
 * the limb can bear whether or not each point touches this step, so a balance
 * command that unloads a point does not shrink its region, while a side or a
 * toe held off the floor does not widen it. Omitted `limb.contacts` select the
 * limb's own bone. The reader returns the points at `floor`, empty when the
 * limb has no shape.
 */
export function preparePhysicalSupportFootprint(
  profile: IAutoMoviePhysicalProfile,
  limb: IAutoMovieFootfallPattern["limbs"][number],
  floor: number,
): (poses: AutoMovieEnginePhysicalBalanceTypes.PoseLookup) => IAutoMovieVector3[] {
  const carriers: readonly string[] = limb.contacts ?? [limb.bone];
  const outlines: ISegmentOutline[] = profile.segments
    .filter((segment: IAutoMoviePhysicalSegment): boolean =>
      carriers.includes(segment.bone),
    )
    .map(
      (segment: IAutoMoviePhysicalSegment): ISegmentOutline => ({
        bone: segment.bone,
        shapes: collectPhysicalSupportColliders(segment)
          .map(prepareShapePoints),
      }),
    );
  return (
    poses: AutoMovieEnginePhysicalBalanceTypes.PoseLookup,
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

/** One contact carrier with its colliders' outlines. */
interface ISegmentOutline {
  bone: string;
  shapes: ((pose: IAutoMovieRigidTransform) => IAutoMovieVector3[])[];
}

/**
 * Prepare a collider's outline: its vertices at a pose, or a rounded shape's
 * bounds' corners, each at the height the outline is taken at.
 */
function prepareShapePoints(
  shape: IAutoMoviePhysicalShape,
): (pose: IAutoMovieRigidTransform) => IAutoMovieVector3[] {
  const corners: readonly IAutoMovieVector3[] | undefined =
    readPhysicalColliderCorners(shape);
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
