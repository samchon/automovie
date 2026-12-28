import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { AutoMovieArchetypePracticeBaton } from "../../models/weapons/AutoMovieArchetypePracticeBaton";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { rodPiece } from "../object-parts/rodPiece";
import { CLUB_BUILD_MODELS } from "../stage-prop-geometry/CLUB_BUILD_MODELS";
import { practiceBatonForm } from "../stage-prop-geometry/practiceBatonForm";

type Measure = IObjectPart.Measure;

const { plus, less, times, least } = MEASURE;

/** A baton up `+Y` from its butt at the origin, which strikes toward `+Z`. */
export function declarePracticeBatonPart(
  params: AutoMovieArchetypePracticeBaton.IPartParams,
  reference: typeof AutoMovieArchetypePracticeBaton.REFERENCE,
): IAutoMoviePartAssembly {
  const { model = "mp24", hold = reference.hold, sweet = reference.sweet } = params;
  const { size, kg } = ownSizes(
    {
      length: CLUB_BUILD_MODELS.baton[model].length,
      diameter: reference.diameter,
      mass: reference.mass,
    },
    params,
    // The mass is that of the shorter baton.
    [model === "mp24" ? undefined : model],
  );
  const { length, diameter } = size;
  const radius: Measure = times(0.5, diameter);
  // The hand's place reaches both ways to the nearer of butt and blow.
  const gripLength: Measure =
    params.gripLength ?? times(2, least(hold, less(length, plus(hold, sweet))));
  return declareObjectPart({
    ...(kg !== undefined ? { kg } : {}),
    pieces: {
      shaft: rodPiece(radius, length, {
        matter: "plastic",
        at: [0, times(0.5, length), 0],
        drawing: practiceBatonForm<string>({ diameter, length, hold, gripLength }),
      }),
    },
    sites: {
      grip: {
        ...bodyGrip([0, hold, 0], "y-z", gripLength, radius, { matter: "plastic" }),
        holds: { turnX: { type: "open" } },
      },
      face: {
        at: [0, less(length, sweet), radius],
        turn: OBJECT_TURNS.Y_TO_POS_Z,
        surface: { type: "point" },
        matter: "plastic",
      },
    },
  });
}
