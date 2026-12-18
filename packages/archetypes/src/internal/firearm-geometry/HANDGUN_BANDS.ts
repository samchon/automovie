import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeHandgun } from "../../models/weapons/AutoMovieArchetypeHandgun";
import { HANDGUN_GP100_SOURCE } from "./HANDGUN_GP100_SOURCE";
import { HANDGUN_GRAZ_PISTOL_SOURCE } from "./HANDGUN_GRAZ_PISTOL_SOURCE";
import { HANDGUN_MODELS } from "./HANDGUN_MODELS";
import { HANDGUN_SHARED } from "./HANDGUN_SHARED";
import { borrowedHandgunBand } from "./borrowedHandgunBand";

/**
 * The band of each free dimension of `createHandgun` a model leaves, by frame,
 * with the sources they are read at: kept apart from the producer, with its
 * models, so each file stays within its size.
 */
export const HANDGUN_BANDS: Readonly<
  Record<
    AutoMovieArchetypeHandgun.Frame,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeHandgun.Dimension, IAutoMovieModelBand>
      >
    >
  >
> = {
  fullSize: HANDGUN_SHARED,
  compact: HANDGUN_SHARED,
  revolver: {
    height: AutoMovieArchetypeBand.metres(
      5.5 * AutoMovieArchetypeUnits.INCH,
      HANDGUN_MODELS.revolver!.saa75!.height!,
      `borrowed from ${HANDGUN_GP100_SOURCE} and the Single Action Army's, because Ruger's Vaquero 5104 sheet gives none (searched: Ruger's spec sheets and manual; records-firearms-revolver.md)`,
      true,
    ),
    width: AutoMovieArchetypeBand.metres(
      1.55 * AutoMovieArchetypeUnits.INCH,
      HANDGUN_MODELS.revolver!.saa75!.width!,
      `borrowed from ${HANDGUN_GP100_SOURCE} and the Single Action Army's, because Ruger's Vaquero 5104 sheet gives none (searched: Ruger's spec sheets and manual; records-firearms-revolver.md)`,
      true,
    ),
    triggerReach: AutoMovieArchetypeBand.metres(
      HANDGUN_MODELS.revolver!.saa75!.triggerReach!,
      3.5 * AutoMovieArchetypeUnits.INCH,
      `borrowed from ${HANDGUN_GP100_SOURCE} and the Single Action Army's, because Ruger's Vaquero 5104 sheet gives none (searched: Ruger's spec sheets and manual; records-firearms-revolver.md)`,
      true,
    ),
    triggerTravel: borrowedHandgunBand(
      HANDGUN_SHARED.triggerTravel,
      "trigger travel",
    ),
    gripDepth: borrowedHandgunBand(
      HANDGUN_SHARED.gripDepth,
      "grip depth estimate",
    ),
  },
  flintlock: {
    triggerReach: borrowedHandgunBand(
      HANDGUN_SHARED.triggerReach,
      "trigger reach",
    ),
    triggerTravel: borrowedHandgunBand(
      HANDGUN_SHARED.triggerTravel,
      "trigger travel",
    ),
    gripDepth: borrowedHandgunBand(
      HANDGUN_SHARED.gripDepth,
      "grip depth estimate",
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      1.16,
      1.16,
      `${HANDGUN_GRAZ_PISTOL_SOURCE}, because no record weighs a Light Dragoon or Sea Service pistol (searched: Museums Victoria, Royal Museums Greenwich; records-firearms-flintlock.md)`,
      true,
    ),
    ball: AutoMovieArchetypeBand.metres(
      0.0135,
      0.0135,
      `${HANDGUN_GRAZ_PISTOL_SOURCE}, because no record gives the British pistols' ball (searched: Museums Victoria, Royal Museums Greenwich; records-firearms-flintlock.md)`,
      true,
    ),
  },
};
