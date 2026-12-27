import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeMop } from "../../models/props/tool/AutoMovieArchetypeMop";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { sweptShaft } from "./sweptShaft";

/** What the joint of the pad is of the shaft's diameter, estimated. */
const JOINT = { cross: 0.8, rise: 1, footWidth: 1.6, footHeight: 0.45 } as const;

/** How far the pad turns to either side about each axis where its author states nothing, degrees. */
const SWIVEL: number = 80;

/** A flat mop on its pad, which turns on a cross under the shaft. */
export function declareMopPart(
  params: AutoMovieArchetypeMop.IPartParams,
  reference: typeof AutoMovieArchetypeMop.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes({ ...reference, headHeight: 0.03, headDepth: 0.12 }, params, [
    params.handle,
  ]);
  const { width, shaftDiameter, headHeight, headDepth } = size;
  const cross: IObjectPart.Measure = scaled<string>(JOINT.cross, shaftDiameter);
  const foot: IObjectPart.Measure = scaled<string>(JOINT.footWidth, shaftDiameter);
  const footHeight: IObjectPart.Measure = scaled<string>(JOINT.footHeight, shaftDiameter);
  const pivot: IObjectPart.Point = [
    0,
    sum<string>(headHeight, scaled<string>(JOINT.rise, shaftDiameter)),
    0,
  ];
  const swivel: IObjectPart.Measure = params.swivel ?? SWIVEL;
  const range: IObjectPart.IMove["range"] = [scaled<string>(-1, swivel), swivel];
  const shaft = sweptShaft(
    params.handle,
    sum<string>(pivot[1], scaled<string>(0.5, cross)),
    size,
  );
  return declareObjectPart({
    kg,
    pieces: {
      head: boxPiece([width, headHeight, headDepth], {
        matter: "plastic",
        on: "roll",
        at: [0, scaled<string>(0.5, headHeight), 0],
        bevel: scaled<string>(0.15, headHeight),
      }),
      foot: boxPiece([foot, footHeight, foot], {
        matter: "plastic",
        on: "roll",
        at: [0, sum<string>(headHeight, scaled<string>(0.5, footHeight)), 0],
      }),
      cross: boxPiece([cross, cross, cross], { matter: "plastic", on: "tilt", at: pivot }),
      ...shaft.pieces,
    },
    components: shaft.components,
    moves: {
      tilt: { type: "hinge", range, at: pivot, turn: OBJECT_TURNS.Y_TO_POS_X_ROLL },
      roll: { type: "hinge", range, at: pivot, turn: OBJECT_TURNS.Y_TO_POS_Z, on: "tilt" },
    },
    sites: {
      face: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "rectangle", width, depth: headDepth },
        matter: "plastic",
        on: "roll",
      },
      ...shaft.sites,
    },
  });
}
