import type { AutoMovieArchetypeEquineStanceCue } from "../../animals/AutoMovieArchetypeEquineStanceCue";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { prepareEquineBodyPose } from "../equine-body-placement/prepareEquineBodyPose";
import { prepareArchetypeOperation } from "../seeded-parameters/prepareArchetypeOperation";
import { afterEquineStanceArchetype } from "./afterEquineStanceArchetype";

/** Prepare an authored stance on the admitted animal's own body. */
export function prepareEquineStanceArchetype<Id extends string, D extends string>(
  animal: AutoMovieArchetype<Id, D>,
  ride: AutoMovieArchetypeRide.IRide<Id, D>,
  cues: readonly AutoMovieArchetypeEquineStanceCue.Cue[],
): AutoMovieArchetype.IAdmission<AutoMovieArchetypeRide.IRide<Id, D>> {
  const body = prepareEquineBodyPose(animal);
  if (!body.success) return body;
  const stance = prepareArchetypeOperation(() => afterEquineStanceArchetype(animal, ride, cues, body.value));
  return stance;
}
