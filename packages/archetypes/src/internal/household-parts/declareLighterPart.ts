import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeLighter } from "../../models/props/household/AutoMovieArchetypeLighter";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { LIGHTER_COLORS } from "../handheld-accessories/LIGHTER_COLORS";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";

type Measure = IObjectPart.Measure;

/**
 * Estimated sizes of the top: the wheel's width by that of the case, its diameter and the
 * button by the case's thickness, and the press of the button and the flame's height, metres.
 */
const TOP = {
  wheelDiameter: 0.6,
  wheelWidth: 0.4,
  buttonDepth: 0.25,
  buttonHeight: 0.3,
  buttonTravel: 0.003,
  flameHeight: 0.015,
  bevel: 0.15,
} as const;

/** A pocket lighter on its base, its wheel across the top and its button behind the wheel. */
export function declareLighterPart(
  params: AutoMovieArchetypeLighter.IPartParams,
  models: typeof AutoMovieArchetypeLighter.MODELS,
  stock: typeof AutoMovieArchetypeLighter.BUILD,
): IAutoMoviePartAssembly {
  const build = { ...stock, ...params.build };
  const colors = { ...LIGHTER_COLORS, ...params.colors };
  const { size, kg } = ownSizes(
    models[params.model ?? "J26"] as Readonly<
      Record<"length" | "width" | "diameter" | "mass", number>
    >,
    params,
    [params.wheelDiameter, params.wheelWidth, params.buttonDepth, params.buttonHeight],
  );
  const { width, diameter: depth } = size;
  const wheelDiameter: Measure = params.wheelDiameter ?? scaled<string>(TOP.wheelDiameter, depth);
  const wheel: Measure = scaled<string>(0.5, wheelDiameter);
  // The body is what the wheel leaves of the height.
  const top: Measure = difference<string>(size.length, wheelDiameter);
  const middle: Measure = scaled<string>(0.5, top);
  const axle: IObjectPart.Point = [0, sum<string>(top, wheel), scaled<string>(build.wheel, depth)];
  const buttonDepth: Measure = params.buttonDepth ?? scaled<string>(TOP.buttonDepth, depth);
  const buttonHeight: Measure = params.buttonHeight ?? scaled<string>(TOP.buttonHeight, depth);
  const buttonWidth: Measure = scaled<string>(build.button, width);
  const back: Measure = scaled<string>(0.5, difference<string>(buttonDepth, depth));
  const pad: IObjectPart.Point = [0, sum<string>(top, buttonHeight), back];
  return declareObjectPart({
    kg,
    pieces: {
      body: boxPiece([width, top, depth], {
        matter: "plastic",
        color: colors.body,
        at: [0, middle, 0],
        bevel: scaled<string>(TOP.bevel, depth),
      }),
      wheel: rodPiece(wheel, params.wheelWidth ?? scaled<string>(TOP.wheelWidth, width), {
        matter: "steel",
        color: colors.wheel,
        on: "wheel",
        at: axle,
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      }),
      valve: boxPiece([buttonWidth, buttonHeight, buttonDepth], {
        matter: "plastic",
        color: colors.button,
        on: "valve",
        at: [0, sum<string>(top, scaled<string>(0.5, buttonHeight)), back],
      }),
    },
    moves: {
      wheel: {
        type: "hinge",
        range: [0, build.strike],
        at: axle,
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      },
      valve: {
        type: "slide",
        range: [0, params.buttonTravel ?? TOP.buttonTravel],
        at: pad,
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
      },
    },
    sites: {
      grip: bodyGrip([0, middle, 0], "y-z", top, scaled<string>(0.5, depth), {
        matter: "plastic",
      }),
      valvePad: {
        at: pad,
        surface: { type: "rectangle", width: buttonWidth, depth: buttonDepth },
        matter: "plastic",
        on: "valve",
      },
      flame: {
        at: [
          0,
          sum<string>(size.length, params.flameHeight ?? TOP.flameHeight),
          scaled<string>(build.flame, depth),
        ],
        surface: { type: "point" },
      },
    },
  });
}
