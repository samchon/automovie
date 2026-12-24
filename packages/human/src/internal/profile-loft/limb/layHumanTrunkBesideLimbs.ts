import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { yieldHumanTrunk } from "./yieldHumanTrunk";

/** Point of a trunk's skin that passes onto the skins of its limbs where each of them leaves it. */
export function layHumanTrunkBesideLimbs(
  trunk: IHumanLimbTube, limbs: readonly IHumanLimbTube[], place: number, turn: number,
): AutoMovieVector3Tuple {
  const bare: AutoMovieVector3Tuple = trunk.at(place, turn);
  const { out } = trunk.bearing(bare, place);
  return limbs.reduce<AutoMovieVector3Tuple>((point, limb) => {
    const beside: number | null = limb.placeOf(point);
    if (beside === null) return point;
    const { direction, out: way } = limb.bearing(point, beside);
    return V.add(
      point,
      V.scale(
        way,
        yieldHumanTrunk(
          limb,
          beside,
          direction,
          limb.over(point, beside),
          V.dot(way, out),
        ),
      ),
    );
  }, bare);
}
