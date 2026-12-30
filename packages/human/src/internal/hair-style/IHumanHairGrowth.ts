import type { IHumanHairHelix } from "../scalp-hair/IHumanHairHelix";
import type { IHumanHairStrands } from "../scalp-hair/IHumanHairStrands";

/** Grow the same selection of follicles and locks with new fibre dimensions. */
export interface IHumanHairGrowth {
  (
    points: number,
    length: number,
    helix: IHumanHairHelix | null,
    fibre: number,
  ): IHumanHairStrands;
}
