import type { AutoMovieArchetypeEquid } from "../../../../templates/animals/AutoMovieArchetypeEquid";
import { MEASURE } from "../authored-measures/MEASURE";
import { frontEdgeSeat } from "../part-templates/frontEdgeSeat";
import type { ITackBearer } from "../tack-parts/ITackBearer";
import { declareHarnessFitting } from "../tack-parts/declareHarnessFitting";
import { declareLeadFitting } from "../tack-parts/declareLeadFitting";
import { declareManeFitting } from "../tack-parts/declareManeFitting";
import { declarePackSaddleFitting } from "../tack-parts/declarePackSaddleFitting";
import { declareReinsFitting } from "../tack-parts/declareReinsFitting";
import { declareSaddleFittings } from "../tack-parts/declareSaddleFittings";
import { declareSideSaddleFittings } from "../tack-parts/declareSideSaddleFittings";
import { declareSurcingleFitting } from "../tack-parts/declareSurcingleFitting";
import { placeOnBack } from "../tack-parts/placeOnBack";
import { TACK_COLORS } from "../tack/TACK_COLORS";
import { fitTack } from "../tack/fitTack";
import type { IQuadrupedFigure } from "./IQuadrupedFigure";
import type { IQuadrupedFitting } from "./IQuadrupedFitting";
import type { IQuadrupedPartInput } from "./IQuadrupedPartInput";
import { tintedFitting } from "./tintedFitting";

/** Every piece of tack that a four-legged animal wears, made to its own figure. */
export function declareTackFittings(
  figure: IQuadrupedFigure,
  body: IQuadrupedPartInput["body"],
  tack: AutoMovieArchetypeEquid.ITack,
): readonly IQuadrupedFitting[] {
  const { saddle, sideSaddle, bareback, surcingle, reins, lead, mane, harness, pack } = tack;
  const colors = { ...TACK_COLORS, ...tack.colors };
  const bearer: ITackBearer = { figure, body, fit: fitTack(tack.fittings), colors };
  const painted = (
    color: string,
    ...fittings: readonly IQuadrupedFitting[]
  ): readonly IQuadrupedFitting[] =>
    fittings.map((fitting) => tintedFitting(fitting, color, colors.metal));
  return [
    ...(saddle !== undefined
      ? painted(colors.saddle, ...declareSaddleFittings(bearer, saddle))
      : []),
    ...(sideSaddle !== undefined
      ? painted(colors.sideSaddle, ...declareSideSaddleFittings(bearer, sideSaddle))
      : []),
    ...(bareback !== undefined
      ? [
          {
            on: {
              trunk: {
                sites: {
                  seat: frontEdgeSeat(
                    placeOnBack(figure, 0, 0, MEASURE.times(0.5, bareback.seatSize)),
                    bareback.seatWidth,
                    bareback.seatSize,
                  ),
                },
              },
            },
          },
        ]
      : []),
    ...(surcingle !== undefined
      ? painted(colors.surcingle, declareSurcingleFitting(bearer, surcingle))
      : []),
    ...(harness !== undefined
      ? painted(colors.harness, declareHarnessFitting(bearer, harness))
      : []),
    ...(pack !== undefined
      ? painted(colors.pack, declarePackSaddleFitting(bearer, pack))
      : []),
    ...(reins !== undefined
      ? [
          declareReinsFitting(
            bearer,
            reins,
            harness !== undefined ? MEASURE.plus(figure.head.radius, harness.strap) : undefined,
          ),
        ]
      : []),
    ...(lead !== undefined ? [declareLeadFitting(bearer, lead)] : []),
    ...(mane !== undefined ? painted(colors.mane, declareManeFitting(bearer, mane)) : []),
  ];
}
