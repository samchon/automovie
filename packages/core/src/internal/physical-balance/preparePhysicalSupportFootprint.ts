import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import { PHYSICAL_STANCE_BALANCE_LIFT } from "../physical-stance/PHYSICAL_STANCE_BALANCE_LIFT";
import type { IPhysicalSupportFootprintSegmentOutline } from "./IPhysicalSupportFootprintSegmentOutline";
import { collectPhysicalSupportColliders } from "./collectPhysicalSupportColliders";
import { prepareShapePoints } from "./prepareShapePoints";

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
): (poses: AutoMovieCorePhysicalBalanceTypes.PoseLookup) => IAutoMovieVector3[] {
  const carriers: readonly string[] = limb.contacts ?? [limb.bone];
  const outlines: IPhysicalSupportFootprintSegmentOutline[] = profile.segments
    .filter((segment: IAutoMoviePhysicalSegment): boolean =>
      carriers.includes(segment.bone),
    )
    .map(
      (
        segment: IAutoMoviePhysicalSegment,
      ): IPhysicalSupportFootprintSegmentOutline => ({
        bone: segment.bone,
        shapes: collectPhysicalSupportColliders(segment)
          .map(prepareShapePoints),
      }),
    );
  return (
    poses: AutoMovieCorePhysicalBalanceTypes.PoseLookup,
  ): IAutoMovieVector3[] => {
    const points: IAutoMovieVector3[] = [];
    for (const { bone, shapes } of outlines) {
      const pose: IAutoMovieRigidTransform | undefined = poses(bone);
      if (!pose) continue;
      for (const pointsOf of shapes) points.push(...pointsOf(pose));
    }
    // Only the face the patch bears on: its vertices within the foot-lift
    // bound of its lowest (`AutoMovieCorePhysicalStanceBalance.LIFT`). A rounded or rolled
    // sole and toes held off the floor do not widen where the centre of
    // pressure can go.
    const lowest: number = Math.min(
      ...points.map((point: IAutoMovieVector3): number => point.y),
    );
    return points
      .filter(
        (point: IAutoMovieVector3): boolean =>
          point.y <= lowest + PHYSICAL_STANCE_BALANCE_LIFT,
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
