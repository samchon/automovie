import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeHandgun } from "../../weapons/AutoMovieArchetypeHandgun";
import { FIREARM_BORROWED } from "../stage-mechanisms/FIREARM_BORROWED";
import { FIREARM_FLINTLOCK_TIME } from "../stage-mechanisms/FIREARM_FLINTLOCK_TIME";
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
        Record<AutoMovieArchetypeHandgun.Dimension, IAutoMovieArchetypeBand>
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
    muzzleVelocity: AutoMovieArchetypeBand.of(
      "m/s",
      725 * AutoMovieArchetypeUnits.FOOT,
      725 * AutoMovieArchetypeUnits.FOOT,
      "borrowed from Hornady's .45 Colt 255 gr Cowboy, 725 fps from a 4.75 in barrel (https://www.hornady.com/ammunition/handgun/45-colt-255-gr-cowboy), because no velocity from the Single Action Army's 7.5 in or the Vaquero's 5.5 in barrel was found (searched: Colt, Ruger, Gun Tests' load tables; records-firearms-revolver.md)",
      true,
    ),
    lockTime: FIREARM_BORROWED,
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
    muzzleVelocity: AutoMovieArchetypeBand.of(
      "m/s",
      385,
      385,
      `${HANDGUN_GRAZ_PISTOL_SOURCE}, because no measured velocity of a British service pistol was found (searched: Griffiths 1856, Robins 1805; records-firearms-flintlock.md)`,
      true,
    ),
    lockTime: FIREARM_FLINTLOCK_TIME,
    ball: AutoMovieArchetypeBand.metres(
      0.0135,
      0.0135,
      `${HANDGUN_GRAZ_PISTOL_SOURCE}, because no record gives the British pistols' ball (searched: Museums Victoria, Royal Museums Greenwich; records-firearms-flintlock.md)`,
      true,
    ),
  },
};
