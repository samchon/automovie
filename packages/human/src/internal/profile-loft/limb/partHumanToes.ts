import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_DIGIT_DETAIL } from "./HUMAN_DIGIT_DETAIL";
import type { IHumanLimbTube } from "./IHumanLimbTube";

/**
 * Two toes at rest lie this far apart at least, in millimetres. Own: skins that
 * face each other join over a gap of up to two cells, and one as wide as that
 * would stay open here and close there. So it is three cells of their skin.
 */
const GAP: number = 3 * HUMAN_DIGIT_DETAIL;
/** The skin gives way over this distance, in millimetres, so that no edge shows. */
const SOFT: number = 0.5;
/**
 * Places between which the gap sets in. Behind them the web joins the toes. The
 * gap opens ever faster up to its whole width, so the floor of the web is steep.
 * One that ran out slowly would be narrower than the cells over a long way and
 * break into teeth.
 */
const WEB = { from: 1.15, to: 1.4 } as const;

/**
 * Keep the toes apart. Two toes that touch flatten each other, so each skin
 * gives way by half of what the gap lacks. The bones stay where they are.
 *
 * @param toes Toes of one foot in their order.
 */
export function partHumanToes(toes: readonly IHumanLimbTube[]): IHumanLimbTube[] {
  return toes.map((toe, i) => {
    const beside: readonly IHumanLimbTube[] = [toes[i - 1], toes[i + 1]].filter((other) => other !== undefined);
    return { ...toe, at: (place, direction) => {
      const point: AutoMovieVector3Tuple = toe.at(place, direction);
      const share: number = Math.min(1, Math.max(0, (place - WEB.from) / (WEB.to - WEB.from))) ** 2;
      if (share === 0) return point;
      return beside.reduce<AutoMovieVector3Tuple>((moved, other) => {
        const level: number | null = other.placeOf(point);
        if (level === null) return moved;
        const lack: number = GAP - other.over(point, level);
        if (lack < -8 * SOFT) return moved;
        const way: number = SOFT * Math.log(1 + Math.exp(lack / SOFT)) / 2;
        return V.add(moved, V.scale(other.bearing(point, level).out, share * way));
      }, point);
    } };
  });
}
