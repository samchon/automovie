import { VASE_REFERENCE } from "./VASE_REFERENCE";
import { VESSEL_BANDS } from "../container-geometry/VESSEL_BANDS";
import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeVase } from "../../../../templates/props/AutoMovieArchetypeVase";
import { scaled } from "../authored-measures/scaled";
import { VESSEL_BUILDS } from "../container-geometry/VESSEL_BUILDS";
import { turnedWall } from "../detail-forms/turnedWall";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { roundVessel } from "../object-parts/roundVessel";

/** An open vase with an upright wall. */
export function declareVasePart(
  params: AutoMovieArchetypeVase.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: Readonly<Record<AutoMovieArchetypeVase.Dimension, number>> = {
      ...VASE_REFERENCE,
      height: VESSEL_BANDS.vase.height.value,
    };
  const build = VESSEL_BUILDS.vase;
  const matter: IObjectPart.Matter = params.matter ?? "glass";
  const { size, kg } = ownSizes(reference, params, [params.wall, params.floor, params.foot, params.matter]);
  const radius: IObjectPart.Measure = scaled<string>(0.5, size.diameter);
  const foot: IObjectPart.Measure = {
    operator: "*",
    left: params.foot ?? build.foot,
    right: radius,
  };
  const floor: IObjectPart.Measure = params.floor ?? params.wall ?? build.floor;
  const vessel = roundVessel({
    outline: [
      { y: 0, radius: foot },
      { y: size.height, radius },
    ],
    wall: params.wall ?? build.wall,
    floor,
    matter,
  });
  const middle: IObjectPart.Measure = scaled<string>(0.5, size.height);
  return declareObjectPart({
    kg,
    pieces: {
      body: {
        ...vessel.pieces.body,
        drawing: turnedWall<string>({
          foot,
          rim: radius,
          wall: params.wall ?? build.wall,
          height: size.height,
          rows: [
            [0, 0],
            [0.25, 0.35],
            [0.65, 0.85],
            [0.88, 0.96],
          ],
        }),
      },
    },
    sites: {
      ...vessel.sites,
      body: bodyGrip([0, middle, 0], "y-x", middle, radius, { matter }),
    },
  });
}
