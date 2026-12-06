import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { AutoMovieEnginePhysicalBalanceTypes } from "../../physics/AutoMovieEnginePhysicalBalanceTypes";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";

/** Read native body poses by bone through prepared segment slots. */
export function readPhysicalSupportSegmentPose(
  indices: Readonly<Record<string, number | undefined>>,
  segments: readonly AutoMovieEngineXpbdBody[],
): AutoMovieEnginePhysicalBalanceTypes.PoseLookup {
  return (bone: string): IAutoMovieRigidTransform | undefined => {
    const body: AutoMovieEngineXpbdBody | undefined =
      segments[indices[bone] ?? -1];
    return body === undefined
      ? undefined
      : { position: body.translation(), rotation: body.rotation() };
  };
}
