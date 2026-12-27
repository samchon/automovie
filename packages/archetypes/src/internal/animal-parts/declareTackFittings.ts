import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { ITackBearer } from "../tack-parts/ITackBearer";
import { declareHarnessFitting } from "../tack-parts/declareHarnessFitting";
import { declareLeadFitting } from "../tack-parts/declareLeadFitting";
import { declareManeFitting } from "../tack-parts/declareManeFitting";
import { declarePackSaddleFitting } from "../tack-parts/declarePackSaddleFitting";
import { declareReinsFitting } from "../tack-parts/declareReinsFitting";
import { declareRidingSeat } from "../tack-parts/declareRidingSeat";
import { declareSaddleFittings } from "../tack-parts/declareSaddleFittings";
import { declareSideSaddleFittings } from "../tack-parts/declareSideSaddleFittings";
import { declareSurcingleFitting } from "../tack-parts/declareSurcingleFitting";
import { placeOnBack } from "../tack-parts/placeOnBack";
import { fitTack } from "../tack/fitTack";
import type { IQuadrupedFigure } from "./IQuadrupedFigure";
import type { IQuadrupedFitting } from "./IQuadrupedFitting";
import type { IQuadrupedPartInput } from "./IQuadrupedPartInput";

/** Every piece of tack that a four-legged animal wears, made to its own figure. */
export function declareTackFittings(
  figure: IQuadrupedFigure,
  body: IQuadrupedPartInput["body"],
  tack: AutoMovieArchetypeEquid.ITack,
): readonly IQuadrupedFitting[] {
  const { saddle, sideSaddle, bareback, surcingle, reins, lead, mane, harness, pack } = tack;
  const bearer: ITackBearer = { figure, body, fit: fitTack(tack.fittings) };
  return [
    ...(saddle !== undefined ? declareSaddleFittings(bearer, saddle) : []),
    ...(sideSaddle !== undefined ? declareSideSaddleFittings(bearer, sideSaddle) : []),
    ...(bareback !== undefined
      ? [
          {
            on: {
              trunk: {
                sites: {
                  seat: declareRidingSeat(
                    placeOnBack(figure, 0, 0, bareback.seatSize / 2),
                    bareback.seatWidth,
                    bareback.seatSize,
                  ),
                },
              },
            },
          },
        ]
      : []),
    ...(surcingle !== undefined ? [declareSurcingleFitting(bearer, surcingle)] : []),
    ...(harness !== undefined ? [declareHarnessFitting(bearer, harness)] : []),
    ...(pack !== undefined ? [declarePackSaddleFitting(bearer, pack)] : []),
    ...(reins !== undefined
      ? [
          declareReinsFitting(
            bearer,
            reins,
            harness !== undefined ? M.plus(figure.head.radius, harness.strap) : undefined,
          ),
        ]
      : []),
    ...(lead !== undefined ? [declareLeadFitting(bearer, lead)] : []),
    ...(mane !== undefined ? [declareManeFitting(bearer, mane)] : []),
  ];
}
