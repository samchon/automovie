import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCandle } from "../../models/props/household/AutoMovieArchetypeCandle";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { ROUND_DRESSES } from "../detail-forms/ROUND_DRESSES";
import { turnedForm } from "../detail-forms/turnedForm";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { LIGHT_COLORS } from "../practical-lighting/LIGHT_COLORS";

type Measure = IObjectPart.Measure;

/** Estimated length and diameter of a wick, metres. */
const WICK = { wick: 0.006, wire: 0.002 } as const;

/** A candle on its base with its wick out of the wax. */
export function declareCandlePart(
  params: AutoMovieArchetypeCandle.IPartParams,
  reference: typeof AutoMovieArchetypeCandle.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      length: reference.length,
      diameter: reference.diameter,
      mass: reference.mass,
      ...WICK,
    },
    params,
  );
  const { length, wick } = size;
  const radius: Measure = scaled<string>(0.5, size.diameter);
  const wax: Measure = difference<string>(length, wick);
  const colors = { ...LIGHT_COLORS.candle, ...params.colors };
  return declareObjectPart({
    kg,
    pieces: {
      shaft: rodPiece(radius, wax, {
        matter: "wax",
        color: colors.wax,
        at: [0, scaled<string>(0.5, wax), 0],
        drawing: turnedForm([
          [0.94, 0],
          [1, 0.02],
          [1, 0.96],
          [0.95, 0.99],
          [0.82, 1],
          [0.4, 0.98],
          [0, 0.97],
        ]),
      }),
      wick: rodPiece(scaled<string>(0.5, size.wire), wick, {
        matter: "fabric",
        color: colors.wick,
        at: [0, difference<string>(length, scaled<string>(0.5, wick)), 0],
        drawing: ROUND_DRESSES.bar,
      }),
    },
    sites: {
      grip: bodyGrip(
        [0, scaled<string>(0.5, length), 0],
        "y-z",
        difference<string>(length, scaled<string>(2, wick)),
        radius,
        { matter: "wax" },
      ),
      light: { at: [0, length, 0], surface: { type: "point" } },
    },
  });
}
