import type {
  IAutoMovieFootfallPattern,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import { AutoMovieEnginePhysicalStanceBalance } from "../../physics/AutoMovieEnginePhysicalStanceBalance";
import { preparePhysicalShapeBoundsLowest } from "../physical-bounds/preparePhysicalShapeBoundsLowest";
import { collectPhysicalSupportColliders } from "./collectPhysicalSupportColliders";

/**
 * Prepare whether a limb is grounded.
 *
 * A point of one of its contact carriers' colliders lies within the floor's
 * contact skin, `AutoMovieEnginePhysicalStanceBalance.LIFT` above `floor`. A
 * foot rolled onto an edge is grounded; a lifted one is not. Omitted
 * `limb.contacts` select the limb's own bone.
 */
export function preparePhysicalSupportGrounded(
  profile: IAutoMoviePhysicalProfile,
  limb: IAutoMovieFootfallPattern["limbs"][number],
  floor: number,
): (poses: AutoMovieEnginePhysicalBalanceTypes.PoseLookup) => boolean {
  const carriers: readonly string[] = limb.contacts ?? [limb.bone];
  const limit: number = floor + AutoMovieEnginePhysicalStanceBalance.LIFT;
  const lowest: IPhysicalSegmentLowest[] = profile.segments
    .filter((segment: IAutoMoviePhysicalSegment): boolean =>
      carriers.includes(segment.bone),
    )
    .map(
      (segment: IAutoMoviePhysicalSegment): IPhysicalSegmentLowest => ({
        bone: segment.bone,
        shapes: collectPhysicalSupportColliders(segment).map(
          (
            shape: IAutoMoviePhysicalShape,
          ): ((pose: IAutoMovieRigidTransform) => number) =>
            preparePhysicalShapeBoundsLowest(
              shape,
            ),
        ),
      }),
    );
  return (poses: AutoMovieEnginePhysicalBalanceTypes.PoseLookup): boolean =>
    lowest.some(({ bone, shapes }: IPhysicalSegmentLowest): boolean => {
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

/** One contact carrier with its colliders' lowest heights. */
interface IPhysicalSegmentLowest {
  bone: string;
  shapes: ((pose: IAutoMovieRigidTransform) => number)[];
}
