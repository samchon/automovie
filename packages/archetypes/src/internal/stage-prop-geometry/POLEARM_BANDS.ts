import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { POLEARM_LANCE_HEADS_SOURCE } from "./POLEARM_LANCE_HEADS_SOURCE";
import { POLEARM_LANCE_HEAD_SOURCE } from "./POLEARM_LANCE_HEAD_SOURCE";
import { POLEARM_LANCE_SOURCE } from "./POLEARM_LANCE_SOURCE";
import { POLEARM_POWER_SOURCE } from "./POLEARM_POWER_SOURCE";
import { POLEARM_SOCKETS_SOURCE } from "./POLEARM_SOCKETS_SOURCE";
import { POLEARM_SPEAR_MASS_SOURCE } from "./POLEARM_SPEAR_MASS_SOURCE";
import { POLEARM_SPEAR_SOURCE } from "./POLEARM_SPEAR_SOURCE";
import { POLEARM_STAFF_SOURCE } from "./POLEARM_STAFF_SOURCE";
import type { AutoMovieArchetypePolearm } from "../../weapons/AutoMovieArchetypePolearm";

/** The band of each polearm's free dimension, by kind. */
export const POLEARM_BANDS: Readonly<
  Record<AutoMovieArchetypePolearm.Kind, Readonly<Partial<Record<AutoMovieArchetypePolearm.Dimension, IAutoMovieArchetypeBand>>>>
> = {
  staff: {
    length: AutoMovieArchetypeBand.metres(
      1.8,
      2.7,
      POLEARM_STAFF_SOURCE,
      true,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.03,
      0.035,
      "a staff's thickness, not read at a source",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      1,
      1.8,
      "an ash staff of these sizes at about 700 kg per cubic metre, not read at a source",
      true,
    ),
  },
  spear: {
    length: AutoMovieArchetypeBand.metres(
      2,
      3,
      POLEARM_SPEAR_SOURCE,
      true,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.016,
      0.0235,
      POLEARM_SOCKETS_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      1.8144,
      2.5798,
      POLEARM_SPEAR_MASS_SOURCE,
    ),
  },
  lance: {
    headLength: AutoMovieArchetypeBand.metres(
      0.207,
      0.277,
      POLEARM_LANCE_HEADS_SOURCE,
      true,
    ),
    headWidth: AutoMovieArchetypeBand.metres(
      0.015,
      0.015,
      `${POLEARM_LANCE_HEAD_SOURCE}, applied to the Pattern 1894`,
      true,
    ),
    headMass: AutoMovieArchetypeBand.of(
      "kg",
      0.18,
      0.18,
      `${POLEARM_LANCE_HEAD_SOURCE}, applied to the Pattern 1894`,
      true,
    ),
    diameter: AutoMovieArchetypeBand.metres(
      0.03,
      0.04,
      POLEARM_POWER_SOURCE,
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      2.19,
      2.19,
      POLEARM_LANCE_SOURCE,
    ),
  },
};
