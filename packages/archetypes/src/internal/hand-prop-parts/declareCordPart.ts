import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeCord } from "../../models/props/equipment/AutoMovieArchetypeCord";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { rodPiece } from "../object-parts/rodPiece";

type Measure = IObjectPart.Measure;

const { times } = MEASURE;

/**
 * A stiff line straight on the floor along `X`. Each end has its hold and a port of the same
 * name, which looks out of the line, so that a plug or a device can be joined there.
 */
export function declareCordPart(
  params: AutoMovieArchetypeCord.IPartParams,
  reference: typeof AutoMovieArchetypeCord.REFERENCE,
): IAutoMoviePartAssembly {
  const { id: _, ...usual } = reference[params.model ?? "rope"];
  const length: Measure = params.length ?? usual.length;
  const diameter: Measure = params.diameter ?? usual.diameter;
  const radius: Measure = times(0.5, diameter);
  const end = (sign: 1 | -1): IObjectPart.Point => [times(sign / 2, length), radius, 0];
  const hold = (sign: 1 | -1): IObjectPart.ISite => ({
    at: end(sign),
    ...(sign === -1 ? { turn: OBJECT_TURNS.TURN_180_Y } : {}),
    surface: { type: "span", length: diameter, radius },
    matter: "fabric",
  });
  return declareObjectPart({
    pieces: {
      line: rodPiece(radius, length, {
        matter: "fabric",
        kg: times(length, params.linearMass ?? usual.linearMass),
        at: [0, radius, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X_ROLL,
      }),
    },
    sites: { firstEnd: hold(1), secondEnd: hold(-1) },
    ports: {
      firstEnd: { at: end(1), turn: OBJECT_TURNS.Y_TO_POS_X_ROLL },
      secondEnd: { at: end(-1), turn: OBJECT_TURNS.Y_TO_NEG_X_ROLL },
    },
  });
}
