import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeBroom } from "../../models/props/tool/AutoMovieArchetypeBroom";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { boxPiece } from "../object-parts/boxPiece";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { sweptShaft } from "./sweptShaft";

/** Estimated density of bristles with the room between them, kg/m³. */
const TUFTS: number = 155;

/** A broom on its bristles, whose shaft takes two hands. */
export function declareBroomPart(
  params: AutoMovieArchetypeBroom.IPartParams,
  reference: typeof AutoMovieArchetypeBroom.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes({ ...reference, headHeight: 0.08, headDepth: 0.05 }, params, [
    params.handle,
    params.bristle,
  ]);
  const { width, headHeight, headDepth } = size;
  const bristle: IObjectPart.Measure = params.bristle ?? scaled<string>(0.65, headHeight);
  const block: IObjectPart.Measure = difference<string>(headHeight, bristle);
  const on: Pick<IObjectPart.IPlaced, "on"> = params.lean === undefined ? {} : { on: "lean" };
  const shaft = sweptShaft(params.handle, headHeight, size);
  return declareObjectPart({
    kg,
    pieces: {
      head: boxPiece([width, block, headDepth], {
        matter: "wood",
        at: [0, sum<string>(bristle, scaled<string>(0.5, block)), 0],
        bevel: scaled<string>(0.1, block),
      }),
      bristles: boxPiece([width, bristle, headDepth], {
        matter: "plastic",
        kgPerM3: TUFTS,
        at: [0, scaled<string>(0.5, bristle), 0],
        ...on,
      }),
      ...shaft.pieces,
    },
    components: shaft.components,
    moves:
      params.lean === undefined
        ? {}
        : {
            lean: {
              type: "hinge",
              range: [scaled<string>(-1, params.lean), params.lean],
              at: [0, bristle, 0],
              turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
            },
          },
    sites: {
      face: {
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "rectangle", width, depth: headDepth },
        matter: "plastic",
        ...on,
      },
      ...shaft.sites,
    },
  });
}
