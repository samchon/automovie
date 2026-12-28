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

const { plus, less, times } = MEASURE;

/**
 * Density of the metal body with its batteries, kg/m³. With it the reference pointer has its
 * reference mass.
 */
const HOUSING: number = 2490;

/**
 * A pen laser lying along `+X`, its lens set back in the open nose at that end, with a thumb
 * button on top.
 */
export function declareLaserPointerPart(
  params: AutoMovieArchetypePresentationTools.IPartParams,
  reference: typeof AutoMovieArchetypePresentationTools.REFERENCE.laserPointer,
  build: AutoMovieArchetypePresentationTools.IBuild,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const { length, diameter, buttonDiameter, buttonTravel } = size;
  const radius: Measure = times(0.5, diameter);
  const nose: Measure = times(build.nose, diameter);
  const noseX: Measure = less(times(0.5, length), nose);
  const lens: Measure = times(build.lens.diameter, radius);
  const deep: Measure = times(build.lens.length, nose);
  const keyRadius: Measure = times(0.5, buttonDiameter);
  // The key's foot stays in the body, up and pressed.
  const foot: Measure = times(build.key.foot, radius);
  const proud: Measure = times(build.key.proud, buttonTravel);
  const keyX: Measure = times(build.button, length);
  const keyTop: IObjectPart.Point = [keyX, plus(diameter, proud), 0];
  const place = (x: Measure): IObjectPart.IPlaced => ({
    at: [x, radius, 0],
    turn: OBJECT_TURNS.Y_TO_POS_X,
  });
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        body: rodPiece(radius, less(length, nose), {
          matter: "aluminium",
          kgPerM3: HOUSING,
          ...place(times(-0.5, nose)),
        }),
        nose: rodPiece(radius, nose, {
          matter: "aluminium",
          bore: lens,
          ...place(plus(noseX, times(0.5, nose))),
        }),
        lens: rodPiece(lens, deep, {
          matter: "glass",
          ...place(plus(noseX, times(0.5, deep))),
        }),
        thumbKey: rodPiece(keyRadius, plus(foot, proud), {
          matter: "aluminium",
          on: "thumbButton",
          at: [keyX, less(keyTop[1], times(0.5, plus(foot, proud))), 0],
        }),
      },
      PROP_DETAILS.presentation,
    ),
    moves: {
      thumbButton: {
        type: "slide",
        range: [0, buttonTravel],
        at: keyTop,
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
      },
    },
    sites: {
      grip: bodyGrip(
        [times(-0.5, nose), radius, 0],
        "x+y",
        less(length, nose),
        radius,
        { matter: "aluminium" },
      ),
      emitterAxis: {
        ...place(plus(noseX, deep)),
        surface: { type: "point" },
        matter: "glass",
      },
      thumbButtonPush: {
        at: keyTop,
        surface: { type: "round", radius: keyRadius },
        matter: "aluminium",
        on: "thumbButton",
      },
    },
  });
}
