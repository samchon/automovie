import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IEquineBodyPosePlaced } from "../equine-body-placement/IEquineBodyPosePlaced";
import type { IEquineBodyPosePrepared } from "../equine-body-placement/IEquineBodyPosePrepared";
import { pointEquineBodyPose } from "../equine-body-placement/pointEquineBodyPose";
import { EQUINE_LIBERTY_CONSTANTS_KNEEL_FOLD } from "./EQUINE_LIBERTY_CONSTANTS_KNEEL_FOLD";
import { segmentsEquineLibertyRows } from "./segmentsEquineLibertyRows";

/**
 * A knelt limb under a trunk: its middle joint (carpus or hock) on the floor
 * under an upright second bar, the cannon and pastern lying along the floor
 * back (`along` -1, a foreleg) or forward (`along` 1, a hind leg under a
 * sit).
 */
export function kneelEquineLibertyRows<Id extends string, D extends string>(
  body: IEquineBodyPosePrepared<Id, D>,
  trunk: AutoMovieArchetypeFrame.IMotion,
  limb: AutoMovieArchetypeQuadrupedBody.Limb,
  forward: IAutoMovieVector3,
  height: number,
  along: number,
): IEquineBodyPosePlaced {
  const lengths: readonly number[] = segmentsEquineLibertyRows(
    body.chains[limb],
  );
  const shoulder: IAutoMovieVector3 = pointEquineBodyPose(
    trunk,
    body.chains[limb][0]!,
  );
  const elbow: number = height + lengths[1]!;
  const back: number = Math.sqrt(
    Math.max(0, lengths[0]! ** 2 - (shoulder.y - elbow) ** 2),
  );
  const carpus: IAutoMovieVector3 = {
    ...AutoMovieEngineVector3.addScaled(shoulder, forward, along * back),
    y: height,
  };
  return {
    kind: "placed",
    anchor: AutoMovieEngineVector3.addScaled(
      carpus,
      forward,
      along * (lengths[2]! + lengths[3]!),
    ),
    fold: EQUINE_LIBERTY_CONSTANTS_KNEEL_FOLD,
    direction: AutoMovieEngineVector3.scale(forward, along),
  };
}
