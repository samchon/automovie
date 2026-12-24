import type { IAutoMovieHumanHairDesign, IAutoMovieHumanHairLock, IAutoMovieHumanScalpHair } from "@automovie/interface";

import { isHumanHairParted } from "../scalp-hair/isHumanHairParted";
import { HUMAN_NAMED_HAIR } from "./HUMAN_NAMED_HAIR";

/**
 * Find the design of authored hair, whether it is given or named.
 *
 * The height over the crown lifts the locks of a cut that falls from its part in
 * proportion to the height that the design was written for.
 *
 * @param hair Hair that `settleHumanScalpHair` returned.
 */
export function styleHumanHair(
  hair: Pick<IAutoMovieHumanScalpHair, "style" | "length" | "curl" | "lift">,
): IAutoMovieHumanHairDesign {
  const { style, length, lift = LIFT }: typeof hair = hair;
  if (typeof style === "object") return style;
  if (style === "short") return HUMAN_NAMED_HAIR.short;
  if (!isHumanHairParted(hair)) return HUMAN_NAMED_HAIR[length <= STANDING ? "standingCrop" : "lyingCrop"];
  const design: IAutoMovieHumanHairDesign = HUMAN_NAMED_HAIR[style === "bob" ? "bob" : "fallingCrop"];
  if (lift === LIFT) return design;
  return {
    ...design,
    locks: design.locks.map((lock: IAutoMovieHumanHairLock): IAutoMovieHumanHairLock => ({
      ...lock,
      path: lock.path.map((point) => ({ ...point, off: point.off * lift / LIFT })),
    })),
  };
}

/** Longest crop that stands, by the contract, millimetres. */
const STANDING: number = 30;

/** Height over the crown that the designs are written for, the contract's default, millimetres. */
const LIFT: number = 16;
