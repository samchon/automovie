import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypeDrumstick } from "../../models/music/AutoMovieArchetypeDrumstick";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { ballPiece } from "../object-parts/ballPiece";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { turnedPiece } from "../object-parts/turnedPiece";
import { DRUMSTICK_5A } from "../percussion-geometry/DRUMSTICK_5A";
import { drumstickDress } from "../percussion-geometry/drumstickDress";
import { dressPieces } from "../stage-prop-parts/dressPieces";

type Measure = IObjectPart.Measure;

const { less, times } = MEASURE;

/** A wooden stick along `+Y` from its butt: a straight shaft, a shoulder that tapers and a bead. */
export function declareDrumstickPart(
  params: AutoMovieArchetypeDrumstick.IPartParams,
  reference: typeof AutoMovieArchetypeDrumstick.REFERENCE,
): IAutoMoviePartAssembly {
  const { size, kg } = ownSizes({ ...reference, ...DRUMSTICK_5A }, params);
  const { length, bead } = size;
  const neckRatio: number = params.neckRatio ?? reference.neckRatio;
  const radius: Measure = times(0.5, size.diameter);
  const shaft: Measure = times(size.shaftFraction, length);
  // The shoulder goes into the bead's middle, so that no gap opens round its narrow end.
  const middle: Measure = less(length, bead);
  const wood = { matter: "wood" } as const;
  return declareObjectPart({
    kg,
    pieces: dressPieces(
      {
        shaft: rodPiece(radius, shaft, { ...wood, at: [0, times(0.5, shaft), 0] }),
        neck: turnedPiece(
          [
            { y: 0, radius },
            { y: less(middle, shaft), radius: times(neckRatio, radius) },
          ],
          { ...wood, at: [0, shaft, 0] },
        ),
        bead: ballPiece(bead, { ...wood, at: [0, middle, 0] }),
      },
      drumstickDress(neckRatio),
    ),
    sites: {
      // The held stretch reaches from the butt as far beyond the middle of the hand.
      grip: bodyGrip([0, size.grip, 0], "y-z", times(2, size.grip), radius, wood),
      face: {
        ...wood,
        at: [0, middle, bead],
        turn: OBJECT_TURNS.UPRIGHT_FACING_POS_Z,
        surface: { type: "point" },
      },
    },
  });
}
