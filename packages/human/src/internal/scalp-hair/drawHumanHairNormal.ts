import type { IHumanHairRandom } from "./IHumanHairRandom";

/** Standard normal draw by Box and Muller. */
export function drawHumanHairNormal(random: IHumanHairRandom): number {
  return Math.sqrt(-2 * Math.log(1 - random.next())) *
    Math.cos(2 * Math.PI * random.next());
}
