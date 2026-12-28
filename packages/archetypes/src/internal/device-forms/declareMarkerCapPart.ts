import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePresentationTools } from "../../models/props/instrument/AutoMovieArchetypePresentationTools";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, times } = MEASURE;

/** A marker's hollow cap lying along `+X`, open toward `-X`. */
export function declareMarkerCapPart(
  params: AutoMovieArchetypePresentationTools.IPartParams,
  reference: typeof AutoMovieArchetypePresentationTools.REFERENCE.whiteboardMarkerCap,
  build: AutoMovieArchetypePresentationTools.IBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const { diameter, capLength } = size;
  const radius: Measure = times(0.5, diameter);
  const half: Measure = times(0.5, capLength);
  const closed: Measure = times(build.capEnd, diameter);
  const place = (x: Measure): IObjectPart.IPlaced => ({
    at: [x, radius, 0],
    turn: OBJECT_TURNS.Y_TO_POS_X,
  });
  const seat: IObjectPart.IPort = place(times(-1, half));
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        wall: rodPiece(radius, capLength, {
          matter: "plastic",
          bore: times(build.bore, radius),
          ...place(0),
        }),
        end: rodPiece(radius, closed, {
          matter: "plastic",
          ...place(plus(half, times(0.5, closed))),
        }),
      },
      PROP_DETAILS.presentation,
    ),
    ports: { seat },
    sites: {
      grip: bodyGrip([0, radius, 0], "x+y", capLength, radius, { matter: "plastic" }),
      seat: { ...seat, surface: { type: "point" } },
    },
  });
}
