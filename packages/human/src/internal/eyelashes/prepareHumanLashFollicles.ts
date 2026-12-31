import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { IHumanHairRandom } from "../scalp-hair/IHumanHairRandom";
import { drawHumanHairNormal } from "../scalp-hair/drawHumanHairNormal";
import type { IHumanLashLaw } from "./IHumanLashLaw";

/**
 * Draw one row in follicle order after selecting the growing sites.
 *
 * @param random Row stream after selection.
 * @param law Dimensions of this row in metres and radians.
 * @param candidates Number of sites along the available margin.
 * @returns Reader of one site's shaft dimensions, or null at a dormant site.
 */
export function prepareHumanLashFollicles(
  random: IHumanHairRandom,
  law: IHumanLashLaw.IRow,
  candidates: number,
) {
  const { clamp, pow, sin } = AutoMovieGeometryMath;
  const { ranks, length, diameter, angle, angleSpread, curl } = law;
  return (i: number, grown: boolean) => {
    // Each site takes two uniforms and five independent Box–Muller
    // pairs. A dormant site still advances the stream before the next one.
    if (!grown) {
      random.advance(2 + 5 * 2);
      return null;
    }
    const s: number = (i + random.next()) / candidates;
    const depth: number = ((i %
      ranks) +
      0.28 +
      0.44 * random.next()) / ranks *
      0.22;
    const long: number = length * (0.5 +
      0.55 * pow(sin(Math.PI * s), 0.65)) *
      clamp(1 + 0.135 * drawHumanHairNormal(random), 0.56, 1.25);
    const fan: number = (s -
      0.43) * 1.42 +
      0.1 * drawHumanHairNormal(random) +
      0.105 * sin(51 * s);
    const lean: number = angle + angleSpread * drawHumanHairNormal(random);
    const turn: number = Math.max(
      0.05,
      curl * (0.55 + 0.45 * sin(Math.PI * s)) + 0.17 * drawHumanHairNormal(random),
    );
    const thick: number = clamp(
      diameter + 0.000011 * drawHumanHairNormal(random),
      0.000035,
      0.000116,
    );
    return { s, depth, long, fan, lean, turn, thick };
  };
}
