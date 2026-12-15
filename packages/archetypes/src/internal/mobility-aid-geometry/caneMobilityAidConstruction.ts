import { AutoMovieCoreVector3 } from "@automovie/core";

import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeMobilityAid } from "../../props/equipment/AutoMovieArchetypeMobilityAid";
import { CANE_HANDLE } from "./CANE_HANDLE";
import type { MobilityAidConstructionCaneContact } from "./MobilityAidConstructionCaneContact";
import { drawMobilityAidConstruction } from "./drawMobilityAidConstruction";
import { mobilityAidConstructionMetal } from "./mobilityAidConstructionMetal";
import { tipMobilityAidConstruction } from "./tipMobilityAidConstruction";

/**
 * Build an offset cane with a floor tip and a handle across its shaft.
 */
export function caneMobilityAidConstruction(
  params: Omit<AutoMovieArchetypeMobilityAid.IParams, "kind">,
  seed?: number,
): AutoMovieArchetype.IConstruction<MobilityAidConstructionCaneContact, AutoMovieArchetypeMobilityAid.Dimension> {
  const admitted = drawMobilityAidConstruction<MobilityAidConstructionCaneContact>(
    "cane",
    params,
    seed,
  );
  if (!admitted.success) return admitted;
  const { builder, d } = admitted.value;
  const height: number = d.height!;
  const r: number = d.diameter! / 2;
  builder.rod(
    "shaft",
    r,
    AutoMovieCoreVector3.create(0, 0, 0),
    AutoMovieCoreVector3.create(0, height - r, 0),
    { color: mobilityAidConstructionMetal },
  );
  builder.rod(
    "handle",
    r,
    AutoMovieCoreVector3.create(0, height - r, -r),
    AutoMovieCoreVector3.create(0, height - r, CANE_HANDLE),
    {
      color: "#2c2f33",
    },
  );
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, height - r, (CANE_HANDLE - r) / 2),
      AutoMovieCoreVector3.create(0, 1, 0),
      AutoMovieCoreVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "power",
    aperture: 2 * r,
    length: CANE_HANDLE + r,
  });

  tipMobilityAidConstruction(builder);
  return { success: true, value: builder.build(d.mass!) };
}
