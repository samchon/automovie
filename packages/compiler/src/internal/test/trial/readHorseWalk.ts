import { HORSE_WALK } from "./HORSE_WALK";

/**
 * Speed and period of the walk for a horse of any height.
 *
 * Both grow with the root of the height, so bodies of different size move alike.
 *
 * @param withers Metres.
 * @returns Metres per second and seconds.
 */
export function readHorseWalk(withers: number): { readonly speed: number; readonly period: number } {
  const size: number = Math.sqrt(withers / HORSE_WALK.withers);
  return { speed: size * HORSE_WALK.speed, period: size * HORSE_WALK.period };
}
