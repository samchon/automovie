import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_DIGIT_DETAIL } from "./HUMAN_DIGIT_DETAIL";
import type { IHumanLimbTube } from "./IHumanLimbTube";

/**
 * Two toes at rest lie this far apart at least, and in their web this far in each
 * other, in millimetres. Own: skins that face each other join over a gap of up to
 * two cells, and one as wide as that would stay open here and close there. So it is
 * three cells of their skin.
 */
const GAP: number = 3 * HUMAN_DIGIT_DETAIL;
/** The skin gives way over this distance, in millimetres, so that no edge shows. */
const SOFT: number = 0.5;
/**
 * Places between which the web ends, half way between the places that a point has
 * on both toes. So both skins give way at once, though one toe starts farther
 * forward than the other. The gap opens ever faster up to its whole width, and the
 * floor of the web is steep. ESTIMATE: the floor lies short of the middle joint of
 * the toes, read on one woman.
 */
const WEB = { from: 1.7, to: 2.15 } as const;
/** The web runs out round a toe over this share of the toe's reach. Own. */
const ROUND: number = 0.25;

/**
 * Join the toes by their webs and keep them apart before these. Two toes meet on a
 * plane across the way from one bone to the other. Behind the end of the web each
 * skin comes out to that plane, however far apart the toes lie. Before it, toes that
 * touch flatten each other: each gives way by half of what the gap lacks. The bones
 * stay where they are.
 *
 * At its root a toe reaches over the bone of the next one. So the skin moves along
 * the line between both bones. The way out of the other bone turns round beyond that
 * bone and would drive the skin farther in.
 *
 * @param toes Toes of one foot in their order.
 */
export function partHumanToes(toes: readonly IHumanLimbTube[]): IHumanLimbTube[] {
  return toes.map((toe, i) => {
    const beside: readonly IHumanLimbTube[] = [toes[i - 1], toes[i + 1]].filter((other) => other !== undefined);
    return { ...toe, at: (place, direction) => {
      const point: AutoMovieVector3Tuple = toe.at(place, direction);
      const bone: AutoMovieVector3Tuple = toe.frame(place).origin;
      return beside.reduce<AutoMovieVector3Tuple>((moved, other) => {
        const level: number | null = other.placeOf(point);
        if (level === null) return moved;
        const next: AutoMovieVector3Tuple = other.frame(level).origin;
        const across: AutoMovieVector3Tuple | null = V.unit(V.sub(next, bone));
        if (!across) return moved;
        const apart: number = V.dot(across, V.sub(next, bone));
        // Each toe reaches as far towards the other bone as that bone does not stand out of it.
        const [own, its]: [number, number] = [apart - toe.over(next, place), apart - other.over(bone, level)];
        const out: number = V.dot(across, V.sub(point, bone));
        const share: number = Math.min(1, Math.max(0, ((place + level) / 2 - WEB.from) / (WEB.to - WEB.from))) ** 2;
        const back: number = share * soften(out - (own - its + apart - GAP) / 2);
        const web: number = (1 - share) * soften(apart - own - its + GAP) / 2 * Math.exp(-(((own - out) / (ROUND * own)) ** 2));
        return V.add(moved, V.scale(across, web - back));
      }, point);
    } };
  });
}

/** A length, and nothing below zero, without an edge between both. */
function soften(length: number): number {
  return SOFT * Math.log(1 + Math.exp(length / SOFT));
}
