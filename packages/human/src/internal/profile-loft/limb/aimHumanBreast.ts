import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanLimbSkin } from "./IHumanLimbSkin";

const ROUNDS: number = 16;
/** The points of the breasts stand no farther to the side than this cosine. */
const SIDE: number = 0.95;
/** A direction that turns by fewer degrees than this has been found. On a chest it is a few millionths of a millimetre. */
const TURN: number = 1e-6;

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
  for (let round: number = 0; round < ROUNDS; ++round) {
    const next: number = AutoMovieGeometryMath.acos(Math.min(SIDE, width / 2 / (ribs.radius(place, direction) + height))) * 180 / Math.PI;
    if (Math.abs(next - direction) < TURN) return next;
    direction = next;
  }
  return direction;
}
