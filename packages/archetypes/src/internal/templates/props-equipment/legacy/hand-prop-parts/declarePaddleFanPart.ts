import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeHandFan } from "../../../../../templates/props/AutoMovieArchetypeHandFan";
import { MEASURE } from "../authored-measures/MEASURE";
import { HAND_FAN_BUILDS } from "../hand-fan/HAND_FAN_BUILDS";
import { HAND_FAN_DRESS } from "../hand-fan/HAND_FAN_DRESS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, times } = MEASURE;

/** Density of the blade, two sheets of paper on a frame of ribs, kg/m³. */
const COVERED: number = 280;

/** A round fan standing on the end of its handle, its blade facing `+Z`. */
export function declarePaddleFanPart(
  params: AutoMovieArchetypeHandFan.IPaddlePartParams,
  reference: (typeof AutoMovieArchetypeHandFan.REFERENCE)["paddle"],
): IAutoMoviePartAssembly {
  const { handleLength: held, handleDiameter: thick, bladeRadius: round, thickness: thin, mass } =
    reference;
  const { size, kg } = ownSizes(
    { handleLength: held, handleDiameter: thick, bladeRadius: round, thickness: thin, mass },
    params,
    [params.build],
  );
  const { spine } = { ...HAND_FAN_BUILDS.paddle, ...params.build };
  const { handleLength, handleDiameter, bladeRadius, thickness } = size;
  const palm: Measure = times(0.5, handleDiameter);
  const centre: Measure = plus(handleLength, bladeRadius);
  const rise: Measure = times(spine.length, bladeRadius);
  const grip: IObjectPart.Point = [0, times(0.5, handleLength), 0];
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        handle: rodPiece(palm, handleLength, { matter: "wood", at: grip }),
        spine: boxPiece(
          [times(spine.width, handleDiameter), rise, times(spine.depth, thickness)],
          { matter: "wood", at: [0, plus(handleLength, times(0.5, rise)), 0] },
        ),
        blade: rodPiece(bladeRadius, thickness, {
          matter: "paper",
          kgPerM3: COVERED,
          at: [0, centre, 0],
          turn: OBJECT_TURNS.Y_TO_POS_Z,
        }),
      },
      HAND_FAN_DRESS,
    ),
    sites: {
      grip: bodyGrip(grip, "y-z", handleLength, palm, { matter: "wood" }),
      tip: {
        at: [0, plus(centre, bladeRadius), 0],
        surface: { type: "span", length: handleDiameter, radius: times(0.5, thickness) },
        matter: "paper",
      },
      face: {
        at: [0, centre, times(0.5, thickness)],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "round", radius: bladeRadius },
        matter: "paper",
      },
    },
  });
}
