import type {
  IAutoMoviePhysicalSegment,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieCorePhysicalSwingReference } from "../../physics/dynamics/AutoMovieCorePhysicalSwingReference";
import { collectPhysicalSupportColliders } from "../physical-balance/collectPhysicalSupportColliders";
import { preparePhysicalShapeBoundsLowest } from "../physical-bounds/preparePhysicalShapeBoundsLowest";

export function preparePhysicalSwingReferenceHang(
  fixed: Pick<AutoMovieCorePhysicalSwingReference.IHangInput, "profile" | "carriers">,
): (
  moment: Omit<AutoMovieCorePhysicalSwingReference.IHangInput, "profile" | "carriers">,
) => number {
  // Each carrier's shapes' lowest points; none for one that is no segment.
  const carriers: ((pose: IAutoMovieRigidTransform) => number)[][] =
    fixed.carriers.map(
      (
        carrier: string,
      ): ((pose: IAutoMovieRigidTransform) => number)[] => {
        const segment: IAutoMoviePhysicalSegment | undefined =
          fixed.profile.segments.find(
            (candidate: IAutoMoviePhysicalSegment): boolean =>
              candidate.bone === carrier,
          );
        return segment
          ? collectPhysicalSupportColliders(segment)
              .map(
                (shape): ((pose: IAutoMovieRigidTransform) => number) =>
                  preparePhysicalShapeBoundsLowest(
                    shape,
                  ),
              )
          : [];
      },
    );
  function below(
    pose: (place: number) => IAutoMovieRigidTransform | undefined,
    endpoint: IAutoMovieVector3,
  ): number {
    let lowest: number = Infinity;
    for (const [place, shapes] of carriers.entries()) {
      const at: IAutoMovieRigidTransform | undefined = pose(place);
      if (!at) continue;
      for (const lowestOf of shapes) lowest = Math.min(lowest, lowestOf(at));
    }
    return lowest === Infinity ? 0 : endpoint.y - lowest;
  }
  return (
    moment: Omit<AutoMovieCorePhysicalSwingReference.IHangInput, "profile" | "carriers">,
  ): number =>
    Math.max(
      0,
      below(moment.planned, moment.endpoint) -
        below(moment.planted, moment.rest),
    );
}
