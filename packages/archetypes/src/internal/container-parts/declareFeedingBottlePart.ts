import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeFeedingBottle } from "../../models/props/container/AutoMovieArchetypeFeedingBottle";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { FEEDING_BOTTLE_BUILD } from "../container-geometry/FEEDING_BOTTLE_BUILD";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { turnedForm } from "../detail-forms/turnedForm";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { roundVessel } from "../object-parts/roundVessel";
import { turnedPiece } from "../object-parts/turnedPiece";

type Measure = IObjectPart.Measure;

/** An infant's bottle, its barrel drawn in to a hollow teat. */
export function declareFeedingBottlePart(
  params: AutoMovieArchetypeFeedingBottle.IPartParams,
  reference: typeof AutoMovieArchetypeFeedingBottle.REFERENCE,
): IAutoMoviePartAssembly {
  const { wall, teat } = FEEDING_BOTTLE_BUILD;
  const matter: IObjectPart.Matter = params.matter ?? "plastic";
  const { size, kg } = ownSizes(reference, params, [params.matter]);
  const radius: Measure = scaled<string>(0.5, size.diameter);
  const barrel: Measure = difference<string>(size.height, size.teatLength);
  const foot: Measure = scaled<string>(0.5, size.teatDiameter);
  const tip: Measure = scaled<string>(teat.tip, foot);
  const vessel = roundVessel({
    outline: [
      { y: 0, radius },
      { y: difference<string>(barrel, scaled<string>(SHOULDER, radius)), radius },
      { y: barrel, radius: foot },
    ],
    wall,
    floor: wall,
    matter,
  });
  const { rest, inside } = vessel.sites;
  return declareObjectPart({
    kg,
    pieces: {
      body: {
        ...vessel.pieces.body,
        drawing: turnedForm([
          [0.9, 0],
          [0.98, 0.02],
          [1, 0.06],
          [1, 0.8],
          [0.95, 0.87],
          [0.84, 0.94],
          [0.72, 0.98],
          [0.7, 1],
        ]),
      },
      nipple: turnedPiece(
        [
          { y: 0, radius: foot, bore: scaled<string>(teat.bore, foot) },
          {
            y: scaled<string>(teat.flange, size.teatLength),
            radius: foot,
            bore: scaled<string>(teat.bore, foot),
          },
          {
            y: size.teatLength,
            radius: tip,
            bore: scaled<string>(teat.hole, foot),
          },
        ],
        {
          matter: "rubber",
          kg: size.teatMass,
          at: [0, barrel, 0],
          drawing: ROUND_DRESSES.easedRing,
        },
      ),
    },
    sites: {
      rest,
      inside,
      grip: bodyGrip(
        [0, scaled<string>(0.5, barrel), 0],
        "y-z",
        scaled<string>(0.6, barrel),
        radius,
        { matter },
      ),
      teat: {
        at: [0, size.height, 0],
        surface: { type: "round", radius: tip },
        matter: "rubber",
      },
    },
  });
}

/** Height of the sloping shoulder as a share of the barrel's radius, an estimate. */
const SHOULDER = 0.4;
