import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { gapToHumanSkin } from "./gapToHumanSkin";
import { leanHumanLimb } from "./leanHumanLimb";
import { sinkHumanLimb } from "./sinkHumanLimb";

/**
 * Point of a limb's skin where the limb leaves its trunk: on the trunk's skin at
 * the root of their band, on its own past the band, and under both before it. A
 * digit leaves the hand or the foot as an arm leaves the chest.
 */
export function layHumanLimbOnTrunk(
  limb: IHumanLimbTube,
  trunk: IHumanLimbTube,
  place: number,
  turn: number,
): AutoMovieVector3Tuple {
  const bare: AutoMovieVector3Tuple = limb.at(place, turn);
  const { out } = limb.bearing(bare, place);
  const beside: number | null = trunk.placeOf(bare);
  const gap: number | null = beside === null
    ? null
    : gapToHumanSkin(trunk, bare, out, LOOK * limb.reach.near * limb.girdle);
  const lean: number = gap === null
    ? 0
    : leanHumanLimb(
        limb,
        place,
        gap,
        V.dot(out, trunk.bearing(bare, beside!).out),
      );
  return V.add(bare, V.scale(out, lean - sinkHumanLimb(limb, place, turn)));
}

/** Skins are looked for this many times as far apart as they may lie to be one, where their bell has fallen to 0.2 %. */
const LOOK: number = 2.5;
