import type { AutoMovieVector2Tuple } from "@automovie/interface";

import { HUMAN_LIP_SECTIONS } from "./HUMAN_LIP_SECTIONS";
import { HUMAN_LIP_SLIT_END } from "./HUMAN_LIP_SLIT_END";
import type { IHumanMouth } from "./IHumanMouth";
import { prepareHumanRimDistance } from "./prepareHumanRimDistance";

/**
 * Register a replacement lip at the stations used for the red, the
 * contact and the end of the slit. Reflect the entire aperture before
 * measuring distance so the median plane never becomes a false rim.
 */
export function fitHumanLipMargin(
  part: IHumanMouth,
  original: IHumanMouth | undefined,
  reject: (reason: string) => false,
): IHumanMouth["beside"] | undefined | false {
  const inherit: boolean = original !== undefined && part.beside === original.beside && part.border !== original.border;
  const stations: number[] = [...HUMAN_LIP_SECTIONS, 0.25, 0.5, 0.75, HUMAN_LIP_SLIT_END, 1].sort((a, b) => a - b);
  const top: AutoMovieVector2Tuple[] = [];
  const bottom: AutoMovieVector2Tuple[] = [];
  let moved: boolean = false;
  for (const side of stations) {
    const [up, ahead] = part.contact(side);
    const level: number = part.middle(side);
    const registered: boolean = up === level && Math.abs(up) < Infinity && Math.abs(ahead) < Infinity;
    if (!registered)
      return reject(`At share ${side} the contact is (${up}, ${ahead}) mm. Expected a finite depth at height ${level} mm.`);
    if (!inherit || !original) continue;
    const high: number = part.border(side, "upper")[0];
    const low: number = part.border(side, "lower")[0];
    if (side === 1 && high !== low)
      return reject(`At cheilion the borders end at heights ${high} and ${low} mm. Expected a common endpoint.`);
    if (!moved) moved = high !== original.border(side, "upper")[0] || low !== original.border(side, "lower")[0];
    top.push([side * part.half, high]);
    if (side !== 1) bottom.push([side * part.half, low]);
  }
  if (!moved) return undefined;
  const mirror = ([x, y]: AutoMovieVector2Tuple): AutoMovieVector2Tuple => [-x, y];
  const side: AutoMovieVector2Tuple[] = [...top, ...bottom.slice(1).reverse()];
  return prepareHumanRimDistance([...side, bottom[0]!, ...side.slice(1).reverse().map(mirror)]);
}
