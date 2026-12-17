import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeLaceUpShoe as Shoe } from "../../props/equipment/AutoMovieArchetypeLaceUpShoe";
import { layoutLaceUpShoe } from "./layoutLaceUpShoe";

/** Return only the two model-space lace anchors after footprint admission. */
export function readLaceUpShoeEyelets(
  params: Shoe.IParams,
  seed?: number,
): AutoMovieArchetype.IAdmission<Record<Shoe.Affordance, IAutoMovieVector3>> {
  const layout: ReturnType<typeof layoutLaceUpShoe> = layoutLaceUpShoe(
    params,
    seed,
  );
  return layout.success
    ? { success: true, value: layout.value.eyelets }
    : layout;
}
