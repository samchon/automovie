import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { AutoMovieCorePhysicalBalanceTypes } from "../../physics/dynamics/AutoMovieCorePhysicalBalanceTypes";
import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";

/** Read native body poses by bone through prepared segment slots. */
export function readPhysicalSupportSegmentPose(
  indices: Readonly<Record<string, number | undefined>>,
  segments: readonly AutoMovieCoreXpbdBody[],
): AutoMovieCorePhysicalBalanceTypes.PoseLookup {
  return (bone: string): IAutoMovieRigidTransform | undefined => {
    const body: AutoMovieCoreXpbdBody | undefined =
      segments[indices[bone] ?? -1];
    return body === undefined
      ? undefined
      : { position: body.translation(), rotation: body.rotation() };
  };
}
