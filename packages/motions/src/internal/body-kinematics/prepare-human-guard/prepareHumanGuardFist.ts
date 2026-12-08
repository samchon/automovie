import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanGuardFist } from "../../guard-pose/IHumanGuardFist";
import type { IFist } from "./IFist";

/**
 * Prepare a guarding fist: a forearm's girth and a quarter forearm ahead of the
 * jaw; a rear hand at ear height a forearm radius outside the ear, a lead hand
 * in front of the shoulder, blended between; a boxing guard between jaw and ear
 * height, half a radius nearer, hugging the ear more the more it leads.
 * Parameter guard: The arm and the guard.
 * Returns: The reader of the fist, world metres, from the face and the
 * shoulder.
 */
export function prepareHumanGuardFist(
  guard: Pick<
    IHumanGuardFist,
    "forearmRadius" | "forearm" | "leading" | "boxing"
  >,
): IFist {
  const { forearmRadius, leading, boxing } = guard;
  const ahead: number = 2 * forearmRadius + 0.25 * guard.forearm;
  const near: number = boxing ? ahead - 0.5 * forearmRadius : ahead;
  const beforeShoulder: boolean = !boxing && leading > 0;
  const hug: number = forearmRadius * (0.5 - leading);
  const trailing: number = 1 - leading;
  return ({ jaw, outward, ear, shoulder, forward }): IAutoMovieVector3 => {
    const outsideEar: number = Math.max(
      0,
      AutoMovieEngineVector3.dot(
        AutoMovieEngineVector3.subtract(ear, jaw),
        outward,
      ),
    );
    const inFrontOfShoulder: number = beforeShoulder
      ? AutoMovieEngineVector3.dot(
          AutoMovieEngineVector3.subtract(shoulder, jaw),
          outward,
        )
      : 0;
    // A turned shoulder can fall inside the head's silhouette. Keep the
    // lead glove at least one forearm radius beyond the ear in an open guard.
    const beside: number = boxing
      ? outsideEar + hug
      : Math.max(inFrontOfShoulder, outsideEar + forearmRadius) * leading +
        (outsideEar + forearmRadius) * trailing;
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        { ...jaw, y: boxing ? 0.5 * (ear.y + jaw.y) : ear.y },
        AutoMovieEngineVector3.scale(outward, beside),
      ),
      AutoMovieEngineVector3.scale(forward, near),
    );
  };
}
