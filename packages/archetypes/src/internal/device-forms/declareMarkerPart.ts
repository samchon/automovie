import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePresentationTools } from "../../models/props/instrument/AutoMovieArchetypePresentationTools";
import { difference } from "../authored-measures/difference";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { PROP_DETAILS } from "../prop-detail/PROP_DETAILS";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/**
 * Density of the thin barrel with the soaked filler in it, kg/m³. With it the reference
 * marker has its reference mass.
 */
const FILLED: number = 563;

/**
 * A marker lying along `+X`, its bare felt tip in a neck at that end and a plug at the
 * other. A cap goes on by its port `seat` at `frontSeat` or `rearSeat`.
 */
export function declareMarkerPart(
  params: AutoMovieArchetypePresentationTools.IPartParams,
  reference: typeof AutoMovieArchetypePresentationTools.REFERENCE.whiteboardMarker,
  build: AutoMovieArchetypePresentationTools.IBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const { length, diameter, tipLength } = size;
  const radius: Measure = times(0.5, diameter);
  const front: Measure = times(0.5, length);
  const shoulder: Measure = less(tipLength, front);
  const neck: Measure = times(build.neck, tipLength);
  const narrow: Measure = times(build.plug, radius);
  const nib: Measure = plus(front, neck);
  const place = (x: Measure): IObjectPart.IPlaced => ({
    at: [x, radius, 0],
    turn: OBJECT_TURNS.Y_TO_POS_X,
  });
  const seats: Record<string, IObjectPart.IPort> = {
    frontSeat: place(front),
    rearSeat: { at: [shoulder, radius, 0], turn: OBJECT_TURNS.Y_TO_NEG_X },
  };
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        barrel: rodPiece(radius, less(length, tipLength), {
          matter: "plastic",
          kgPerM3: FILLED,
          ...place(times(0.5, tipLength)),
        }),
        plug: rodPiece(narrow, tipLength, {
          matter: "plastic",
          ...place(less(times(0.5, tipLength), front)),
        }),
        neck: rodPiece(narrow, neck, {
          matter: "plastic",
          ...place(plus(front, times(0.5, neck))),
        }),
        tip: turnedPiece(
          [
            { y: 0, radius: times(build.nibBase, radius) },
            { y: times(difference<never>(1, build.neck), tipLength), radius: times(build.nibEnd, radius) },
          ],
          { matter: "fabric", ...place(nib) },
        ),
      },
      PROP_DETAILS.presentation,
    ),
    ports: seats,
    sites: {
      grip: bodyGrip(
        [times(0.5, tipLength), radius, 0],
        "x+y",
        less(length, tipLength),
        radius,
        { matter: "plastic" },
      ),
      tip: {
        ...place(plus(front, tipLength)),
        surface: { type: "round", radius: times(build.nibEnd, radius) },
        matter: "fabric",
      },
      frontSeat: { ...seats.frontSeat!, surface: { type: "point" } },
      rearSeat: { ...seats.rearSeat!, surface: { type: "point" } },
    },
  });
}
