import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePaymentHardware } from "../../../../templates/props/AutoMovieArchetypePaymentHardware";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BAR_LAYS } from "../object-parts/BAR_LAYS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";

type Measure = IObjectPart.Measure;

/** How far a drawn mark stands off the card, so that it shows, metres. */
const RELIEF: number = 0.00002;

/**
 * A payment card lying with its chip up, the chip end toward `-X` and the magnetic stripe
 * along the far edge of the underside.
 */
export function declarePaymentCardPart(
  params: AutoMovieArchetypePaymentHardware.IPartParams,
  reference: typeof AutoMovieArchetypePaymentHardware.REFERENCE.paymentCard,
  { chip, corner, film, stripe }: AutoMovieArchetypePaymentHardware.IBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const { width, height, thickness } = size;
  const middle: Measure = scaled<string>(0.5, thickness);
  const side: Measure = scaled<string>(0.5, width);
  const filmThickness: Measure = scaled<string>(film, thickness);
  /** A mark on one face, its middle and sizes in shares of the card. */
  const mark = (
    { x, y, width: wide, height: deep }: AutoMovieArchetypePaymentHardware.IPatch,
    level: Measure,
    matter: IObjectPart.Matter,
  ): IObjectPart.IPiece =>
    boxPiece([scaled<string>(wide, width), RELIEF, scaled<string>(deep, height)], {
      matter,
      drawn: true,
      at: [scaled<string>(x, width), level, scaled<string>(y, height)],
    });
  return declareObjectPart({
    kg,
    pieces: {
      card: boxPiece([width, thickness, height], {
        matter: "plastic",
        at: [0, middle, 0],
        slab: {
          along: "y",
          corner: scaled<string>(corner, height),
          round: scaled<string>(0.2, thickness),
        },
      }),
      laminate: boxPiece([width, filmThickness, height], {
        matter: "plastic",
        drawn: true,
        at: [0, difference<string>(thickness, scaled<string>(0.5, filmThickness)), 0],
        slab: {
          along: "y",
          corner: scaled<string>(corner, height),
          round: scaled<string>(0.2, filmThickness),
        },
      }),
      chip: mark(chip, sum<string>(thickness, scaled<never>(0.5, RELIEF)), "steel"),
      // Half of the stripe's sheet lies in the card, so that the card rests on its face.
      stripe: mark(stripe, 0, "plastic"),
    },
    sites: {
      // The straight run of the edge between its two rounded corners.
      grip: bodyGrip([side, middle, 0], "z+x", scaled<string>(difference<never>(1, scaled<never>(2, corner)), height), middle, {
        matter: "plastic",
      }),
      chipEnd: {
        at: [scaled<string>(-1, side), middle, 0],
        turn: BAR_LAYS["z-x"].site,
        surface: { type: "rectangle", width: height, depth: thickness },
        matter: "plastic",
      },
      magstripe: {
        at: [scaled<string>(stripe.x, width), 0, scaled<string>(stripe.y, height)],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: {
          type: "rectangle",
          width: scaled<string>(stripe.width, width),
          depth: scaled<string>(stripe.height, height),
        },
        matter: "plastic",
      },
      tapFace: {
        at: [0, thickness, 0],
        surface: { type: "rectangle", width, depth: height },
        matter: "plastic",
      },
    },
  });
}
