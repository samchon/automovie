import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBed } from "../../../furniture/AutoMovieArchetypeBed";
import * as CareBedConstruction from "../CareBedConstruction";

import type { HospitalContact } from "./HospitalContact";
import { draw } from "./draw";

/**
 * Build a wheeled hospital bed with its patient surface, side seats, and
 * siderails.
 */
export function hospital(
  params: Omit<AutoMovieArchetypeBed.IParams, "kind">,
  seed?: number,
): AutoMovieArchetype<HospitalContact, AutoMovieArchetypeBed.Dimension> {
  const { builder, d }: ReturnType<typeof draw<HospitalContact>> =
    draw<HospitalContact>("hospital", params, seed);
  CareBedConstruction.hospital(builder, d);
  return builder.build(d.mass!);
}
