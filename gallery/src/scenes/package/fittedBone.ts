import { AutoMovieArchetypeArmour } from "@automovie/archetypes";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieConstraintError,
  IAutoMovieResult,
} from "@automovie/interface";

import { PlaygroundConstraintRefusal } from "../../playground/package/PlaygroundConstraintRefusal";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";

/**
 * Name the bone a fitted costume piece rides, as its model states it, and take
 * that bone for the piece.
 *
 * A wearer takes one fitted piece a bone. A gauntlet is refused, since its
 * fingers ride bones of their own and one placed object rides one bone.
 *
 * @param object The placed piece.
 * @param worn Its wearer and side.
 * @param taken The bones its wearer already covers, which receives this one.
 * @returns The bone, or why the piece cannot be worn.
 */
export function fittedBone(
  object: IPlaygroundComposition.IObject,
  worn: IPlaygroundComposition.IWornFitted,
  taken: Set<AutoMovieHumanoidBone>,
): IAutoMovieResult<AutoMovieHumanoidBone, IAutoMovieConstraintError, null> {
  const kind: AutoMovieArchetypeArmour.Kind | undefined =
    AutoMovieArchetypeArmour.KINDS.find((one) => one === object.kind);
  if (kind === undefined)
    return PlaygroundConstraintRefusal.unavailable(
      object.subject, "kind", object.kind,
      `${object.subject} is no piece of armour fitted to its wearer.`,
      "Name a kind of armour, or wear the object at an offset on a bone.",
    );
  if (kind === "gauntlet")
    return PlaygroundConstraintRefusal.unavailable(
      object.subject, "kind", kind,
      `The fitted piece ${object.subject} is split over several bones, which one placed object cannot ride.`,
      "Place the fitting as separate bone pieces.",
    );
  const bone: AutoMovieHumanoidBone =
    kind === "vambrace" || kind === "greave"
      ? AutoMovieArchetypeArmour.bone(kind, worn.side ?? "left")
      : AutoMovieArchetypeArmour.bone(kind);
  if (taken.has(bone))
    return PlaygroundConstraintRefusal.unavailable(
      object.subject, "worn", bone,
      `${worn.subject} wears two fitted pieces on ${bone}; a fitting takes one a bone.`,
      "Give this wearer one fitted piece per bone.",
    );
  taken.add(bone);
  return { success: true, value: bone };
}
