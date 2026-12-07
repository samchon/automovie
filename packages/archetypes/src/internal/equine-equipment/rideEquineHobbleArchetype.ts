import type {
  IAutoMovieModelPart,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { EQUINE_HOBBLE_WORLD } from "./EQUINE_HOBBLE_WORLD";
import { cuffEquineHobbleArchetype } from "./cuffEquineHobbleArchetype";
import { idsAnnularFitting } from "./idsAnnularFitting";

/**
 * The hobble's ride on an equid's ride: each cuff follows its fore cannon.
 * @param hobble The hobble.
 * @param ride The hobbled equid's ride.
 * @returns The hobble's ride, posed in world coordinates.
 */
export function rideEquineHobbleArchetype<Id extends string, D extends string>(
  hobble: AutoMovieArchetype<never, never>,
  ride: AutoMovieArchetypeRide.IRide<Id, D>,
): AutoMovieArchetypeRide.IRide<never, never> {
  const left: ReadonlySet<string> = new Set(idsAnnularFitting("leftCuff"));
  const right: ReadonlySet<string> = new Set(idsAnnularFitting("rightCuff"));
  function at(seconds: number): AutoMovieArchetypeRide.ISample<never, never> {
    const horse: AutoMovieArchetypeRide.ISample<Id, D> = ride.at(seconds);
    const leftCuff: IAutoMovieTransform = cuffEquineHobbleArchetype(
      horse,
      "leftFore",
    );
    const rightCuff: IAutoMovieTransform = cuffEquineHobbleArchetype(
      horse,
      "rightFore",
    );
    const parts: IAutoMovieModelPart[] = hobble.parts.map(
      (part: IAutoMovieModelPart): IAutoMovieModelPart => {
        const transform: IAutoMovieTransform | undefined = left.has(part.id)
          ? leftCuff
          : right.has(part.id)
            ? rightCuff
            : undefined;
        return transform === undefined ? part : { ...part, transform };
      },
    );
    return {
      archetype: hobble.reposed(parts),
      placement: AutoMovieArchetypeFrame.copy(EQUINE_HOBBLE_WORLD),
      trajectory: horse.trajectory,
    };
  }
  return {
    plan: ride.plan,
    duration: ride.duration,
    instants: ride.instants,
    at,
    frame: (): IAutoMovieTransform =>
      AutoMovieArchetypeFrame.copy(EQUINE_HOBBLE_WORLD),
  };
}
