import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { MEASURE } from "../authored-measures/MEASURE";
import { MICROPHONE_DRESS } from "../microphone/MICROPHONE_DRESS";
import type { MICROPHONE_PUBLISHED } from "../microphone/MICROPHONE_PUBLISHED";
import { MICROPHONE_HANDLE } from "../microphone/MICROPHONE_HANDLE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { less, times } = MEASURE;

/** A steel basket over the capsule, mostly air, an estimate, kg/m³. */
const GRILLE = { matter: "steel", kgPerM3: 1200 } as const;

/**
 * A die-cast tube with a transformer in it, kg/m³. With this density the reference microphone has
 * its reference mass.
 */
const HANDLE = { matter: "steel", kgPerM3: 3934 } as const;

/**
 * A handheld microphone lying along `+X`, its handle from the tail at the origin to the grille,
 * whose far end is the mouth's side.
 */
export function declareHandheldPart(
  params: AutoMovieArchetypeMicrophone.IPartParams<"handheld">,
  reference: (typeof MICROPHONE_PUBLISHED)["handheld"],
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes(reference, params);
  const { head, length, tail } = size;
  const axis: Measure = times(0.5, head);
  const handle: Measure = times(0.5, tail);
  const neck: Measure = less(length, head);
  const middle: IObjectPart.Point = [times(0.5, neck), axis, 0];
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        handle: {
          // Its switch looks up.
          ...rodPiece(handle, neck, {
            ...HANDLE,
            at: middle,
            turn: OBJECT_TURNS.UPRIGHT_FACING_POS_X,
          }),
          drawing: MICROPHONE_HANDLE,
        },
        grille: ballPiece(axis, { ...GRILLE, at: [less(length, axis), axis, 0] }),
      },
      MICROPHONE_DRESS.handheld,
    ),
    sites: {
      grip: bodyGrip(middle, "x+y", neck, handle, { matter: "steel" }),
      // The working point, where the sound enters.
      head: {
        at: [length, axis, 0],
        turn: OBJECT_TURNS.Y_TO_POS_X,
        surface: { type: "point" },
        matter: "steel",
      },
    },
  });
}
