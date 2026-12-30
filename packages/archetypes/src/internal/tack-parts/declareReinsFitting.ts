import type { AutoMovieArchetypeEquid } from "../../models/animals/equid/AutoMovieArchetypeEquid";
import type { IQuadrupedFitting } from "../animal-parts/IQuadrupedFitting";
import { turnAgainst } from "../animal-parts/turnAgainst";
import { MEASURE as M } from "../authored-measures/MEASURE";
import type { IStandingBodies } from "../part-templates/IStandingBodies";
import { aheadFrame } from "../part-templates/aheadFrame";
import type { ITackBearer } from "./ITackBearer";
import { placeAtMouth } from "./placeAtMouth";

/**
 * Two reins as the runs that the hands hold over the withers, each toward its ring of the bit.
 *
 * The held run stays with the trunk and the ring goes with the head. A part has no rope, so
 * what lies between the two is staged between the sites `<side>Rein` and `<side>Bit`.
 *
 * @param bitted How far beside the mouth a driving bridle has its own bit's rings; the reins
 *   lay theirs when absent.
 */
export function declareReinsFitting(
  bearer: ITackBearer,
  { grip, width }: AutoMovieArchetypeEquid.IReins,
  bitted?: IStandingBodies.Measure,
): IQuadrupedFitting {
  const { figure, fit } = bearer;
  const { ring, apart, rise, short } = fit.reins;
  const sides = ([["left", 1], ["right", -1]] as const).map(([side, sign]) => {
    const bit = placeAtMouth(
      bearer,
      M.times(sign, bitted ?? M.times(ring, figure.withers)),
    );
    const hand: IStandingBodies.Point = [
      M.times(sign, apart),
      M.plus(figure.back, rise),
      M.less(M.times(0.5, figure.barrel.trunk), short),
    ];
    return { side, bit, hand };
  });
  return {
    on: {
      trunk: {
        sites: Object.fromEntries(
          sides.map(({ side, bit, hand }): [string, IStandingBodies.ISite] => [
            `${side}Rein`,
            {
              at: hand,
              turn: aheadFrame(hand, bit.model),
              holds: { turnX: { type: "open" } },
              surface: { type: "span", length: grip, radius: M.times(0.5, width) },
              material: "leather",
            },
          ]),
        ),
      },
      ...(bitted !== undefined
        ? {}
        : {
            head: {
              sites: Object.fromEntries(
                sides.map(({ side, bit }): [string, IStandingBodies.ISite] => [
                  `${side}Bit`,
                  {
                    at: bit.head,
                    turn: turnAgainst(figure.head.lean),
                    holds: {},
                    surface: { type: "point" },
                  },
                ]),
              ),
            },
          }),
    },
  };
}
