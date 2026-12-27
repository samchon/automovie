import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeVase } from "../../models/props/container/AutoMovieArchetypeVase";
import { scaled } from "../authored-measures/scaled";
import { VESSEL_BUILDS } from "../container-geometry/VESSEL_BUILDS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { roundVessel } from "../object-parts/roundVessel";

/** An open vase with an upright wall. */
export function declareVasePart(
  params: AutoMovieArchetypeVase.IPartParams,
  reference: Readonly<Record<AutoMovieArchetypeVase.Dimension, number>>,
): IAutoMoviePartAssembly {
  const build = VESSEL_BUILDS.vase;
  const matter: IObjectPart.Matter = params.matter ?? "glass";
  const { size, kg } = ownSizes(reference, params, [params.wall, params.matter]);
  const radius: IObjectPart.Measure = scaled<string>(0.5, size.diameter);
  const vessel = roundVessel({
    outline: [
      { y: 0, radius: scaled<string>(build.foot, radius) },
      { y: size.height, radius },
    ],
    wall: params.wall ?? build.wall,
    floor: params.wall ?? build.floor,
    matter,
  });
  const middle: IObjectPart.Measure = scaled<string>(0.5, size.height);
  return declareObjectPart({
    kg,
    pieces: vessel.pieces,
    sites: {
      ...vessel.sites,
      body: bodyGrip([0, middle, 0], "y-x", middle, radius, { matter }),
    },
  });
}
