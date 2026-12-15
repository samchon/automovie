import { AutoMovieCoreQuaternion, AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieArchetypeEquineEncounterCue } from "../../animals/equine/AutoMovieArchetypeEquineEncounterCue";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import type { IEquineEncounterSurface } from "./IEquineEncounterSurface";
import { centerEquineEncounter } from "./centerEquineEncounter";
import { surfaceEquineEncounter } from "./surfaceEquineEncounter";

/**
 * Where a hoof's endpoint goes to touch a region of the other horse, and the
 * surface's outward normal, both in the attacker's halted base model space.
 */
export function hoofEquineEncounter<Id extends string, D extends string>(
  me: AutoMovieArchetypeRide.ISample<Id, D>,
  other: AutoMovieArchetypeRide.ISample<Id, D>,
  region: AutoMovieArchetypeEquineEncounterCue.Region,
  limb: AutoMovieArchetypeQuadrupedBody.Limb,
): AutoMovieArchetypeEquineEncounterCue.IContact {
  const from: IAutoMovieVector3 = centerEquineEncounter(
    me,
    AutoMovieArchetypeQuadrupedBody.BONES[limb][0],
  );
  const aimed: IEquineEncounterSurface = surfaceEquineEncounter(
    other,
    region,
    from,
    false,
  );
  const inverse: IAutoMovieQuaternion = AutoMovieCoreQuaternion.inverse(
    me.placement.rotation,
  );
  return {
    point: AutoMovieCoreQuaternion.rotateVector(
      inverse,
      AutoMovieCoreVector3.subtract(aimed.point, me.placement.translation),
    ),
    normal: AutoMovieCoreQuaternion.rotateVector(inverse, aimed.normal),
  };
}
