import { AutoMovieEngineAnkleDorsiflexion } from "@automovie/engine";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HumanFootRotation } from "../foot-support/HumanFootRotation";
import type { IHumanFootHeadingPitch } from "../foot-support/IHumanFootHeadingPitch";
import { WALK_LEG_ANKLE } from "./WALK_LEG_ANKLE";
import { WALK_LEG_PLANTAR } from "./WALK_LEG_PLANTAR";

/**
 * The unloaded ankle's clamp of a foot's pitch against its shank's lean,
 * under a prepared heading.
 */
export function prepareWalkLegAnkleRangeAt(
  hip: IAutoMovieVector3,
  ankle: IAutoMovieVector3,
  rotation: IAutoMovieQuaternion,
  direction: IHumanFootHeadingPitch,
  lean: (hip: IAutoMovieVector3, ankle: IAutoMovieVector3) => number,
): IAutoMovieQuaternion {
  const shank: number = lean(hip, ankle);
  const pitch: number = direction.pitch;
  const clamped: number = Math.min(
    -shank + AutoMovieEngineAnkleDorsiflexion.unloaded - WALK_LEG_ANKLE,
    Math.max(-shank - WALK_LEG_PLANTAR + WALK_LEG_ANKLE, pitch),
  );
  return clamped === pitch
    ? rotation
    : HumanFootRotation(direction.heading, clamped);
}
