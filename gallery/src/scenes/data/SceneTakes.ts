import { AutoMovieHumanBodyAnatomy } from "@automovie/human";

import { PLAYGROUND_BODIES } from "../../playground/data/PLAYGROUND_BODIES";
import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import type { IScene } from "../structures/IScene";
import { exchangeBodies } from "./exchangeBodies";

/**
 * The takes most scenes offer beside themselves: another seed, other bodies
 * and other skill. Each varies one choice of the same composition, so the
 * takes side by side show what that one choice changes.
 */
export namespace SceneTakes {
  /**
   * The four standard takes of a composition.
   *
   * @param composition The scene's composition.
   * @param skill The skill every performer has in the last take.
   * @returns The scene itself, a second seed, the bodies exchanged, and every performer at `skill`.
   */
  export function of(
    composition: IPlaygroundComposition,
    skill: IPlaygroundComposition.Proficiency = "novice",
  ): IScene.ITake[] {
    return [
      { label: "The scene" },
      { label: "Another seed", seed: `${composition.seed}-2` },
      {
        label: "Other bodies",
        bodies: Object.fromEntries(
          composition.performers.map(
            (
              performer: IPlaygroundComposition.IPerformer,
            ) => [
              performer.subject,
              EXCHANGE.get(performer.body) ?? performer.body,
            ],
          ),
        ),
      },
      {
        label: `Every performer ${skill}`,
        proficiency: Object.fromEntries(
          composition.performers.map(
            (
              performer: IPlaygroundComposition.IPerformer,
            ) => [
              performer.subject,
              skill,
            ],
          ),
        ),
      },
    ];
  }

  /** The body each installed body is exchanged for. */
  const EXCHANGE: ReadonlyMap<string, string> = exchangeBodies(
    new Map(Object.entries(PLAYGROUND_BODIES).map(([id, { mass, parameters }]) => {
      const { stature, upperArmLength, forearmLength } = AutoMovieHumanBodyAnatomy.resolve(parameters);
      return [id, [stature, upperArmLength + forearmLength, mass]];
    })),
  );
}
