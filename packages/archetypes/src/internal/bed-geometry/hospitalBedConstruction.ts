import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBed } from "../../furniture/AutoMovieArchetypeBed";
import { hospitalCareBedConstruction } from "./hospitalCareBedConstruction";

import type { BedConstructionHospitalContact } from "./BedConstructionHospitalContact";
import { drawBedConstruction } from "./drawBedConstruction";

/**
 * Build a wheeled hospital bed with its patient surface, side seats, and
 * siderails.
 */
export function hospitalBedConstruction(
  params: Omit<AutoMovieArchetypeBed.IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<BedConstructionHospitalContact, AutoMovieArchetypeBed.Dimension> {
  const { builder, d }: ReturnType<typeof drawBedConstruction<BedConstructionHospitalContact>> =
    drawBedConstruction<BedConstructionHospitalContact>("hospital", params, seed);
  hospitalCareBedConstruction(builder, d);
  return builder.build(d.mass!);
}
