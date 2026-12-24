import type { IHumanLimbSkin } from "./IHumanLimbSkin";

const ROUNDS: number = 16;
/** The points of the breasts stand no farther to the side than this cosine. */
const SIDE: number = 0.95;

/**
 * Direction of the left breast's point from the middle of the chest, in degrees,
 * so that both points stand `width` apart on the drawn section. Where the chest
 * is too narrow for that, they stand at its sides.
 *
 * @param ribs Skin of the chest without its breasts.
 * @param height How far the point stands out of that skin.
 */
export function aimHumanBreast(ribs: IHumanLimbSkin, place: number, width: number, height: number): number {
  let direction: number = 45;
  for (let round: number = 0; round < ROUNDS; ++round)
    direction = Math.acos(Math.min(SIDE, width / 2 / (ribs.radius(place, direction) + height))) * 180 / Math.PI;
  return direction;
}
