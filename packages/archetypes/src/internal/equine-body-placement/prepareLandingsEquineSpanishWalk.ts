import { AutoMovieCoreKeyframeSearch } from "@automovie/core";

import { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";
import type { AutoMovieArchetypeRide } from "../../core/AutoMovieArchetypeRide";
import { EQUINE_SPANISH_WALK_FORES } from "./EQUINE_SPANISH_WALK_FORES";
import type { EquineSpanishWalkFore } from "./EquineSpanishWalkFore";
import type { IEquineSpanishWalkFootprint } from "./IEquineSpanishWalkFootprint";
import type { IEquineSpanishWalkLimb } from "./IEquineSpanishWalkLimb";
import { landingEquineSpanishWalk } from "./landingEquineSpanishWalk";

/**
 * Read each named fore landing once in the base ride and retain the
 * footprints; a limb with fewer than two landings keeps none.
 * @param ride The base walk.
 * @returns Each fore limb's bones, footprints and landing search.
 */
export function prepareLandingsEquineSpanishWalk<
  Id extends string,
  D extends string,
>(ride: AutoMovieArchetypeRide.IRide<Id, D>): readonly IEquineSpanishWalkLimb[] {
  const atTime: Map<number, IEquineSpanishWalkFootprint[]> = new Map();
  const limbs: readonly IEquineSpanishWalkLimb[] = EQUINE_SPANISH_WALK_FORES.map(
    (limb: EquineSpanishWalkFore): IEquineSpanishWalkLimb => {
      const bones: readonly AutoMovieArchetypeQuadrupedBody.Bone[] =
        AutoMovieArchetypeQuadrupedBody.BONES[limb];
      const label: string = `${limb}On`;
      const times: readonly number[] = ride.instants
        .filter(
          (instant: AutoMovieArchetypeRide.IRideInstant): boolean =>
            instant.label === label,
        )
        .map((instant: AutoMovieArchetypeRide.IRideInstant): number => instant.time);
      const landings: number[] = [];
      if (times.length > 1)
        for (const [index, time] of times.entries()) {
          const footprint: IEquineSpanishWalkFootprint = {
            hoof: bones[3]!,
            landings,
            index,
          };
          const feet: IEquineSpanishWalkFootprint[] | undefined =
            atTime.get(time);
          if (feet === undefined) atTime.set(time, [footprint]);
          else feet.push(footprint);
        }
      return {
        bones,
        landings,
        after: AutoMovieCoreKeyframeSearch.prepareFirstAfter(
          times.length,
          (index: number): number => times[index]!,
        ),
      };
    },
  );
  for (const [time, feet] of atTime) {
    const { archetype, placement } = ride.at(time);
    for (const foot of feet)
      foot.landings[foot.index] = landingEquineSpanishWalk(
        archetype.parts,
        placement,
        foot.hoof,
      );
  }
  return limbs;
}
