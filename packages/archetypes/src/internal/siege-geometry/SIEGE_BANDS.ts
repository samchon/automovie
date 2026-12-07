import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeSiegeEngine } from "../../weapons/AutoMovieArchetypeSiegeEngine";
import { SIEGE_BEAM } from "./SIEGE_BEAM";
import { SIEGE_HANSEN_SOURCE } from "./SIEGE_HANSEN_SOURCE";
import { SIEGE_HAUL } from "./SIEGE_HAUL";
import { SIEGE_PULLERS } from "./SIEGE_PULLERS";
import { SIEGE_SAIMRE_SOURCE } from "./SIEGE_SAIMRE_SOURCE";
import { SIEGE_TARVER_SOURCE } from "./SIEGE_TARVER_SOURCE";
import { SIEGE_UNREAD_SOURCE } from "./SIEGE_UNREAD_SOURCE";

/**
 * The band of each dimension of a siege engine, by kind.
 */
export const SIEGE_BANDS: Readonly<
  Record<
    AutoMovieArchetypeSiegeEngine.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeSiegeEngine.Dimension, IAutoMovieArchetypeBand>
      >
    >
  >
> = {
  trebuchet: {
    armLength: AutoMovieArchetypeBand.metres(
      5.85,
      5.85,
      `${SIEGE_SAIMRE_SOURCE}: the long arm 5.85 m`,
    ),
    shortArm: AutoMovieArchetypeBand.metres(
      1.2,
      1.2,
      `${SIEGE_SAIMRE_SOURCE}: the short arm 1.2 m`,
    ),
    axleHeight: AutoMovieArchetypeBand.metres(
      3.15,
      3.15,
      `${SIEGE_SAIMRE_SOURCE}: axle height 3.15 m`,
    ),
    counterweight: AutoMovieArchetypeBand.of(
      "kg",
      2000,
      4000,
      `${SIEGE_SAIMRE_SOURCE}: 2000 kg tested, 4000 kg rated`,
    ),
    projectile: AutoMovieArchetypeBand.of(
      "kg",
      15,
      15,
      `${SIEGE_SAIMRE_SOURCE}: 15 kg cast cement, thrown 168 m`,
    ),
    cocked: AutoMovieArchetypeBand.of(
      "degrees",
      32,
      32,
      `${SIEGE_SAIMRE_SOURCE}: the beam's initial angle to the horizon, 32 degrees`,
    ),
    release: AutoMovieArchetypeBand.of(
      "degrees",
      70,
      70,
      `${SIEGE_HANSEN_SOURCE}: the sling's free end released at about 70 degrees from the horizontal, taken as the arm's travel because the sling's swing is not modelled; provisional`,
      true,
    ),
    armMass: AutoMovieArchetypeBand.of(
      "kg",
      300,
      600,
      `${AutoMovieArchetypeBand.TYPICAL_MASS}: the beam's mass, ${SIEGE_UNREAD_SOURCE}`,
      true,
    ),
    frameWidth: AutoMovieArchetypeBand.metres(
      1.5,
      2.5,
      `the posts' spread, an estimate, ${SIEGE_UNREAD_SOURCE}`,
      true,
    ),
    winchRadius: AutoMovieArchetypeBand.metres(
      0.3,
      0.5,
      `the windlass's handle radius, an estimate: Hansen's crew cocked with block and tackle, no winch being read; ${SIEGE_UNREAD_SOURCE}`,
      true,
    ),
    winchRatio: AutoMovieArchetypeBand.of(
      "",
      10,
      20,
      `the windlass's turns per turn of the arm, an estimate, ${SIEGE_UNREAD_SOURCE}`,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      4000,
      8000,
      `${AutoMovieArchetypeBand.TYPICAL_MASS}: the whole engine with its box, ${SIEGE_UNREAD_SOURCE}`,
      true,
    ),
  },
  mangonel: {
    armLength: AutoMovieArchetypeBand.metres(
      (SIEGE_BEAM * 6) / 7,
      (SIEGE_BEAM * 6) / 7,
      `${SIEGE_TARVER_SOURCE}: the beam 16 ft at al-Tarsusi's six to one, its long arm six sevenths of it`,
    ),
    shortArm: AutoMovieArchetypeBand.metres(
      SIEGE_BEAM / 7,
      SIEGE_BEAM / 7,
      `${SIEGE_TARVER_SOURCE}: the short arm one seventh of the 16 ft beam`,
    ),
    axleHeight: AutoMovieArchetypeBand.metres(
      12 * AutoMovieArchetypeUnits.FOOT,
      12 * AutoMovieArchetypeUnits.FOOT,
      `${SIEGE_TARVER_SOURCE}: the uprights 12 ft high`,
    ),
    counterweight: AutoMovieArchetypeBand.of(
      "kg",
      SIEGE_PULLERS * SIEGE_HAUL,
      SIEGE_PULLERS * SIEGE_HAUL,
      `${SIEGE_TARVER_SOURCE}: twenty pullers, each taken to haul as hard as 25 kg hangs, an estimate (a puller's force is not measured); the weight that pulls as hard as the crew, provisional`,
      true,
    ),
    projectile: AutoMovieArchetypeBand.of(
      "kg",
      2.5,
      2.5,
      `${SIEGE_TARVER_SOURCE}: stones of around 2.5 kg, thrown 100 m on average`,
    ),
    cocked: AutoMovieArchetypeBand.of(
      "degrees",
      0,
      0,
      `${SIEGE_TARVER_SOURCE}: the arm swings a little over 90 degrees and the ropes stop it just past the vertical, so it starts about level; provisional`,
      true,
    ),
    release: AutoMovieArchetypeBand.of(
      "degrees",
      60,
      60,
      `the arm's travel at release, an estimate: Tarver gives the release hook's 30 to 40 degrees, not the arm's; ${SIEGE_UNREAD_SOURCE}`,
      true,
    ),
    armMass: AutoMovieArchetypeBand.of(
      "kg",
      40,
      80,
      `${AutoMovieArchetypeBand.TYPICAL_MASS}: the beam's mass, ${SIEGE_UNREAD_SOURCE}`,
      true,
    ),
    frameWidth: AutoMovieArchetypeBand.metres(
      12 * AutoMovieArchetypeUnits.FOOT,
      12 * AutoMovieArchetypeUnits.FOOT,
      `${SIEGE_TARVER_SOURCE}: the base's struts 12 and 16 ft, the shorter taken as the posts' spread; provisional`,
      true,
    ),
    winchRadius: AutoMovieArchetypeBand.metres(
      0.3,
      0.5,
      `the windlass's handle radius, an estimate: a traction engine is hauled by its crew; ${SIEGE_UNREAD_SOURCE}`,
      true,
    ),
    winchRatio: AutoMovieArchetypeBand.of(
      "",
      10,
      20,
      `the windlass's turns per turn of the arm, an estimate, ${SIEGE_UNREAD_SOURCE}`,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      300,
      600,
      `${AutoMovieArchetypeBand.TYPICAL_MASS}: the whole engine, ${SIEGE_UNREAD_SOURCE}`,
      true,
    ),
  },
};
