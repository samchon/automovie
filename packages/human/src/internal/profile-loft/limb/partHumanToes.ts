import {
  AutoMovieGeometryMath,
  AutoMovieGeometrySolidVector as V,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_DIGIT_DETAIL } from "./HUMAN_DIGIT_DETAIL";
import type { IHumanLimbTube } from "./IHumanLimbTube";

/**
 * Two toes at rest lie this many cells apart at least, and in their web this many
 * cells in each other. Own: skins that face each other join over a gap of up to
 * two cells, and one as wide as that would stay open here and close there. So it is
 * three cells of their skin.
 */
const GAP_CELLS: number = 3;
/** The skin gives way over this distance at reference digit detail, in millimetres, so that no edge shows. */
const SOFT: number = 0.5;
/**
 * Places between which the web ends, half way between the places that a point has
 * on both toes. So both skins give way at once, though one toe starts farther
 * forward than the other. The gap opens ever faster up to its whole width, and the
 * floor of the web is steep. ESTIMATE: the floor lies short of the middle joint of
 * the toes, read on one woman.
 */
const WEB = { from: 1.55, to: 2.2 } as const;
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
 * @param detail Finest cell of the toe skin in millimetres, scaling the 3-cell gap and softness.
 */
export function partHumanToes(
  toes: readonly IHumanLimbTube[],
  detail: number = HUMAN_DIGIT_DETAIL,
): IHumanLimbTube[] {
  const gap: number = GAP_CELLS * detail;
  const soft: number = SOFT * (detail / HUMAN_DIGIT_DETAIL);
  return toes.map((toe, i) => {
    const beside: readonly IHumanLimbTube[] = [toes[i - 1], toes[i + 1]].filter((
      other,
    ) => other !== undefined);
    if (beside.length === 0) return toe;
    return { ...toe, at: (place, direction) => {
      const point: AutoMovieVector3Tuple = toe.at(place, direction);
      let origin: AutoMovieVector3Tuple | undefined;
      let ray: AutoMovieVector3Tuple | undefined;
      return beside.reduce<AutoMovieVector3Tuple>((moved, other) => {
        const level: number | null = other.placeOf(point);
        if (level === null) return moved;
        origin ??= toe.frame(place).origin;
        const bone = origin;
        const next: AutoMovieVector3Tuple = other.frame(level).origin;
        const difference = V.sub(next, bone);
        const across: AutoMovieVector3Tuple | null = V.unit(difference);
        if (!across) return moved;
        const apart: number = V.dot(across, difference);
        // Each toe reaches as far towards the other bone as that bone does not stand out of it.
        const [own, its]: [number, number] = [apart - toe.over(next, place), apart - other.over(bone, level)];
        ray ??= V.sub(point, bone);
        const out: number = V.dot(across, ray);
        const along: number = Math.min(1, Math.max(0, ((place + level) / 2 - WEB.from) / (WEB.to - WEB.from)));
        const share: number = along * along;
        const back: number = share === 0 ? 0 : share * soften(out - (own - its + apart - gap) / 2, soft);
        let web: number = 0;
        if (share < 1) {
          const lift = (1 - share) * soften(apart - own - its + gap, soft) / 2;
          if (lift !== 0) {
            const offset: number = (own - out) / (ROUND * own);
            web = lift * AutoMovieGeometryMath.exp(-(offset * offset));
          }
        }
        return web === back ? moved : V.add(moved, V.scale(across, web - back));
      }, point);
    } };
  });
}

/** The web runs out round a toe over this share of the toe's reach. Own. */
const ROUND: number = 0.25;

/** A length, and nothing below zero, without an edge between both. */
function soften(length: number, soft: number): number {
  return soft *
    AutoMovieGeometryMath.log(1 + AutoMovieGeometryMath.exp(length / soft));
}
