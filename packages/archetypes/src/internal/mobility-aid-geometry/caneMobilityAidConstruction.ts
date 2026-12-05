import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeMobilityAid } from "../../props/AutoMovieArchetypeMobilityAid";
import { MobilityAidRecipe } from "./MobilityAidRecipe";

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
): AutoMovieArchetype<MobilityAidConstructionCaneContact, AutoMovieArchetypeMobilityAid.Dimension> {
  const { builder, d }: ReturnType<typeof drawMobilityAidConstruction<MobilityAidConstructionCaneContact>> =
    drawMobilityAidConstruction<MobilityAidConstructionCaneContact>("cane", params, seed);
  const height: number = d.height!;
  const r: number = d.diameter! / 2;
  builder.rod(
    "shaft",
    r,
    AutoMovieEngineVector3.create(0, 0, 0),
    AutoMovieEngineVector3.create(0, height - r, 0),
    { color: mobilityAidConstructionMetal },
  );
  builder.rod(
    "handle",
    r,
    AutoMovieEngineVector3.create(0, height - r, -r),
    AutoMovieEngineVector3.create(0, height - r, MobilityAidRecipe.HANDLE),
    {
      color: "#2c2f33",
    },
  );
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(
        0,
        height - r,
        (MobilityAidRecipe.HANDLE - r) / 2,
      ),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "power",
    aperture: 2 * r,
    length: MobilityAidRecipe.HANDLE + r,
  });

  tipMobilityAidConstruction(builder);
  return builder.build(d.mass!);
}
