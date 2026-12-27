import type {
  IAutoMovieHumanHairDesign,
  IAutoMovieHumanHairLock,
  IAutoMovieHumanScalpHair,
} from "@automovie/interface";

import { reachHumanHair } from "../scalp-hair/reachHumanHair";
import { resolveHumanHairHelix } from "../scalp-hair/resolveHumanHairHelix";
import { HUMAN_NAMED_CUTS } from "./HUMAN_NAMED_CUTS";

/**
 * Find the design of authored hair, whether it is given or named.
 *
 * This is the one place that reads the name of a cut. The height over the crown
 * lifts the locks of every design in proportion to the usual height.
 *
 * @param hair Hair that `settleHumanScalpHair` returned.
 */
export function styleHumanHair(
  hair: Pick<IAutoMovieHumanScalpHair, "style" | "length" | "curl" | "lift">,
): IAutoMovieHumanHairDesign {
  const { style, length, curl, lift = LIFT }: typeof hair = hair;
  const reach: number = reachHumanHair(
    length / 1000,
    resolveHumanHairHelix(curl),
  );
  const design: IAutoMovieHumanHairDesign = typeof style === "object"
    ? style
    : HUMAN_NAMED_CUTS[style].find(({ until }): boolean => reach <= until)!.design;
  if (lift === LIFT) return design;
  return {
    ...design,
    locks: design.locks.map(
      (lock: IAutoMovieHumanHairLock): IAutoMovieHumanHairLock => ({
        ...lock,
        path: lock.path.map((point) => ({
          ...point,
          off: point.off * lift / LIFT,
        })),
      }),
    ),
  };
}

/** Height over the crown that the designs are written for, the contract's default, millimetres. */
const LIFT: number = 16;
