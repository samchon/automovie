import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeSculptingStand } from "../../models/props/household/AutoMovieArchetypeSculptingStand";
import { difference } from "../authored-measures/difference";
import { quotient } from "../authored-measures/quotient";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { FITTING_DETAILS } from "../prop-detail/FITTING_DETAILS";
import { SCULPTING_STAND_COLORS } from "../sculpting-stand/SCULPTING_STAND_COLORS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

/** Estimated bore of the column by its diameter, and the pinched edge by the disc's. */
const SHARES = { bore: 0.88, rimLength: quotient<never>(2, 7) } as const;

/** The base is cast as a ribbed shell, which leaves a quarter of its outline iron, kg/m3. */
const RIBBED: number = 1800;

/** A round base, a tubular column and a wooden disc that turns on it without limit. */
export function declareSculptingStandPart(
  params: AutoMovieArchetypeSculptingStand.IPartParams,
  reference: typeof AutoMovieArchetypeSculptingStand.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(
    {
      height: reference.height,
      discDiameter: reference.discDiameter,
      discThickness: reference.discThickness,
      columnDiameter: reference.columnDiameter,
      baseDiameter: reference.baseDiameter,
      baseThickness: reference.baseThickness,
      mass: reference.mass,
    },
    params,
  );
  const { height, discDiameter, discThickness, columnDiameter, baseThickness } = size;
  const colors = { ...SCULPTING_STAND_COLORS, ...params.colors };
  const radius: Measure = scaled<string>(0.5, discDiameter);
  const under: Measure = difference<string>(height, discThickness);
  const middle: Measure = difference<string>(height, scaled<string>(0.5, discThickness));
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        base: rodPiece(scaled<string>(0.5, size.baseDiameter), baseThickness, {
          matter: "iron",
          color: colors.base,
          kgPerM3: RIBBED,
          at: [0, scaled<string>(0.5, baseThickness), 0],
        }),
        column: rodPiece(
          scaled<string>(0.5, columnDiameter),
          difference<string>(under, baseThickness),
          {
            matter: "steel",
            color: colors.column,
            bore: scaled<string>(scaled<never>(0.5, SHARES.bore), columnDiameter),
            at: [0, scaled<string>(0.5, sum<string>(under, baseThickness)), 0],
          },
        ),
        disc: rodPiece(radius, discThickness, {
          matter: "wood",
          color: colors.disc,
          on: "turn",
          at: [0, middle, 0],
        }),
      },
      FITTING_DETAILS.sculptingStand,
    ),
    moves: { turn: { type: "hinge", range: "endless", at: [0, under, 0] } },
    sites: {
      top: {
        at: [0, height, 0],
        surface: { type: "round", radius },
        matter: "wood",
        on: "turn",
      },
      edge: {
        at: [0, middle, radius],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: {
          type: "rectangle",
          width: params.rimLength ?? scaled<string>(SHARES.rimLength, discDiameter),
          depth: discThickness,
        },
        matter: "wood",
        on: "turn",
      },
    },
  });
}
