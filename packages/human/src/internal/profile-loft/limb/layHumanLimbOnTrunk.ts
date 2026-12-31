import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { gapToHumanSkin } from "./gapToHumanSkin";
import { leanHumanLimb } from "./leanHumanLimb";
import { sinkHumanLimb } from "./sinkHumanLimb";

/**
 * Point of a limb's skin where the limb passes into the skin that carries it, as
 * the leg does into the foot: on that skin at the root of their band, on its own
 * past the band, and under both before it.
 */
export function layHumanLimbOnTrunk(
  limb: IHumanLimbTube,
  trunk: IHumanLimbTube,
  place: number,
  turn: number,
  accuracyMm?: number,
): AutoMovieVector3Tuple {
  const bare: AutoMovieVector3Tuple = limb.at(place, turn);
  const { band } = limb.reach;
  const sink: number = sinkHumanLimb(limb, place, turn);
  if (!band?.near || (place - band.from) / (band.to - band.from) >= 1)
    return sink === 0 ? bare : AutoMovieGeometrySolidVector.add(bare, AutoMovieGeometrySolidVector.scale(limb.bearing(bare, place).out, -sink));
  const { out } = limb.bearing(bare, place);
  const beside: number | null = trunk.placeOf(bare);
  // The bell limits a rise onto the neighbouring skin. A dive instead ends
  // at the bone. An offset heel may end even before that point.
  const height = beside === null ? null : trunk.over(bare, beside);
  const inside = height !== null && height < 0;
  const radius = inside && sink === 0 ? 0 : AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(bare, limb.frame(place).origin), out);
  const gap: number | null = gapToHumanSkin(
    trunk,
    bare,
    out,
    inside ? LOOK * band.near * limb.girdle : radius,
    height,
    accuracyMm === undefined ? undefined : accuracyMm / 10,
  );
  const lean: number = gap === null
    ? 0
    : leanHumanLimb(
        limb,
        place,
        gap,
        inside && beside !== null
          ? AutoMovieGeometrySolidVector.dot(out, trunk.bearing(bare, beside).out)
          : 1,
      );
  if (sink === 0) return lean === 0 ? bare : AutoMovieGeometrySolidVector.add(bare, AutoMovieGeometrySolidVector.scale(out, lean));
  if (gap === null && beside === null) return AutoMovieGeometrySolidVector.add(bare, AutoMovieGeometrySolidVector.scale(out, -sink));
  // At a narrow side the mean radius can exceed the space left to the
  // bone. Keep the same fraction of the available radius in the dive.
  const depth: number = sink *
    Math.min(1, (radius + lean) / (limb.tipGirdle ?? limb.girdle));
  return AutoMovieGeometrySolidVector.add(bare, AutoMovieGeometrySolidVector.scale(out, lean - depth));
}

/** Skins are looked for this many times as far apart as they may lie to be one, where their bell has fallen to 0.2 %. */
const LOOK: number = 2.5;
