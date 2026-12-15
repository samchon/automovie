import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanConicLoft,
} from "@automovie/interface";

import type { AutoMovieHumanEmptyProbes } from "../../../generation/anatomy/AutoMovieHumanEmptyProbes";
import { humanConicLoftAxis } from "../../conic/conic-loft/humanConicLoftAxis";
import { humanEmptyProbesRound } from "./humanEmptyProbesRound";

/**
 * A cutter's probe: the origin of its path at the middle of its fields'
 * station domain, from its first knot to its last.
 *
 * @param name The probe's name.
 * @param family The family the figure cuts with, as `cut` returns it.
 * @returns The placed probe.
 */
export function humanEmptyProbesMiddle(
  name: string,
  family: IAutoMovieHumanConicLoft.IFamily,
): AutoMovieHumanEmptyProbes.IProbe {
  const station: number = (family.knots[0]! + family.knots.at(-1)!) / 2;
  return {
    type: "placed",
    name,
    derivation: `the middle station ${humanEmptyProbesRound(station)} mm of the path of ${family.name}`,
    point: [
      ...humanConicLoftAxis(family).at(station).origin,
    ] as AutoMovieVector3Tuple,
  };
}
