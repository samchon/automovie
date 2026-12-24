import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { smoothHumanShare } from "./smoothHumanShare";

/**
 * Two toes at rest lie this far apart at least, in millimetres. Own: less than
 * half a cell of their skin would join them by crumbs.
 */
const GAP: number = 1.4;
/** The skin gives way over this distance, in millimetres, so that no edge shows. */
const SOFT: number = 0.5;
/** Places between which the gap sets in. Behind them the web joins the toes. */
const WEB = { from: 1.15, to: 1.4 } as const;

/**
 * Keep the toes apart. Two toes that touch flatten each other, so each skin
 * gives way by half of what the gap lacks. The bones stay where they are.
 *
 * @param toes Toes of one foot in their order.
 */
export function partHumanToes(
  toes: readonly IHumanLimbTube[],
): IHumanLimbTube[] {
  return toes.map((toe, i) => {
    const beside: readonly IHumanLimbTube[] = [toes[i - 1], toes[i + 1]].filter(
      (other) => other !== undefined,
    );
    return {
      ...toe,
      at: (place, direction) => {
        const point: AutoMovieVector3Tuple = toe.at(place, direction);
        const share: number = smoothHumanShare(
          (place - WEB.from) / (WEB.to - WEB.from),
        );
        if (share === 0) return point;
        return beside.reduce<AutoMovieVector3Tuple>((moved, other) => {
          const level: number | null = other.placeOf(point);
          if (level === null) return moved;
          const lack: number = GAP - other.over(point, level);
          if (lack < -8 * SOFT) return moved;
          const way: number = SOFT * Math.log(1 + Math.exp(lack / SOFT)) / 2;
          return V.add(
            moved,
            V.scale(other.bearing(point, level).out, share * way),
          );
        }, point);
      },
    };
  });
}
