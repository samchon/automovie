import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBowl } from "../../models/props/container/AutoMovieArchetypeBowl";
import { scaled } from "../authored-measures/scaled";
import { VESSEL_BUILDS } from "../container-geometry/VESSEL_BUILDS";
import { VESSEL_MODELS } from "../container-geometry/VESSEL_MODELS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { roundVessel } from "../object-parts/roundVessel";

/** An open bowl that widens from its foot to its rim. */
export function declareBowlPart(
  params: AutoMovieArchetypeBowl.IPartParams,
): IAutoMoviePartAssembly {
  const build = VESSEL_BUILDS.bowl;
  const matter: IObjectPart.Matter = params.matter ?? "ceramic";
  const { size, kg } = ownSizes(VESSEL_MODELS.bowl[params.model ?? "ikea365"], params, [
    params.wall,
    params.matter,
  ]);
  const radius: IObjectPart.Measure = scaled<string>(0.5, size.diameter);
  const foot: IObjectPart.Measure = scaled<string>(build.foot, radius);
  const vessel = roundVessel({
    outline: [
      { y: 0, radius: foot },
      { y: size.height, radius },
    ],
    wall: params.wall ?? build.wall,
    floor: params.wall ?? build.floor,
    matter,
  });
  return declareObjectPart({
    kg,
    pieces: vessel.pieces,
    sites: {
      ...vessel.sites,
      body: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "round", radius: foot },
        matter,
      },
    },
  });
}
