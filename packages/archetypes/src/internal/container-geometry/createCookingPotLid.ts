import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCookingPot } from "../../models/props/household/AutoMovieArchetypeCookingPot";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { touching } from "../contact-surfaces/touching";
import { dressModel } from "../detail-forms/dressModel";
import { VESSEL_BUILDS } from "./VESSEL_BUILDS";
import { VESSEL_COLORS } from "./VESSEL_COLORS";
import { VESSEL_LID_DRESS } from "./VESSEL_LID_DRESS";
import { VESSEL_UNITS } from "./VESSEL_UNITS";
import { declareVesselLid } from "./declareVesselLid";
import { detailVesselLid } from "./detailVesselLid";

/**
 * The lid of a pot as a thing of its own, standing on its lip, which a hand puts on
 * and takes away.
 */
export function createCookingPotLid(
  params: AutoMovieArchetypeCookingPot.ILidParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCookingPot.Affordance,
  AutoMovieArchetypeCookingPot.Dimension
> {
  const { detail, location, id, wall = VESSEL_BUILDS.saucepan.wall, build, colors, ...fixed } = params;
  const made = { ...VESSEL_BUILDS.saucepan.lid, ...build };
  const lid = declareVesselLid(
    made,
    wall,
    { ...VESSEL_COLORS.saucepan, ...colors },
    0,
  );
  const model: IAutoMovieModelDeclaration<
    AutoMovieArchetypeCookingPot.Affordance,
    AutoMovieArchetypeCookingPot.Dimension
  > = {
    type: "model",
    location,
    id: id ?? "lid",
    name: "pot lid",
    draw: {
      family: "vesselLid",
      units: VESSEL_UNITS,
      fixed,
      limits: authoredLimits(VESSEL_UNITS, {
        diameter: "The lid lies on a rim of this diameter.",
        mass: "The lid has a positive mass.",
      }),
    },
    // The plate is declared on height zero with its lip below.
    stands: true,
    parts: lid.parts,
    connections: lid.connections,
    sites: touching([
      ...lid.sites,
      {
        id: "seat",
        at: {
          part: "lid",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ]),
    physics: { mass: { dimension: "mass" }, material: "steel" },
  };
  return dressModel(model, detail, VESSEL_LID_DRESS, () =>
    detailVesselLid(made, wall),
  );
}
