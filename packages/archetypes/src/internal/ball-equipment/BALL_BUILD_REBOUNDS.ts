import type { IAutoMovieModelBand } from "@automovie/interface";

import { AutoMovieArchetypeBand } from "../../models/core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeBall } from "../../models/sport/equipment/AutoMovieArchetypeBall";

/**
 * How high a rule lets each kind's ball come back, and from what drop, metres.
 *
 * The squash ball's is read at its playing temperature of 45 degrees Celsius.
 */
export const BALL_BUILD_REBOUNDS: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeBall.Kind,
      Readonly<{ drop: number; rise: IAutoMovieModelBand }>
    >
  >
> = {
  basketball: {
    drop: 1.8,
    rise: AutoMovieArchetypeBand.metres(
      1.035,
      1.085,
      "FIBA Official Basketball Rules, Equipment 2.4: 1035 to 1085 mm back from 1800 mm",
    ),
  },
  tennis: {
    drop: 2.54,
    rise: AutoMovieArchetypeBand.metres(
      1.35,
      1.47,
      "ITF Rules of Tennis, Appendix I: 135 to 147 cm back from 254 cm onto a rigid base",
    ),
  },
  football: {
    drop: 2,
    rise: AutoMovieArchetypeBand.metres(
      1.35,
      1.65,
      "FIFA Quality Programme for footballs: 1.35 to 1.65 m back from 2 m",
    ),
  },
  tableTennis: {
    drop: 0.305,
    rise: AutoMovieArchetypeBand.metres(
      0.24,
      0.265,
      "ITTF Technical Leaflet T3 (2018): 240 to 265 mm back from 305 mm onto a steel block",
    ),
  },
  padel: {
    drop: 2.54,
    rise: AutoMovieArchetypeBand.metres(
      1.35,
      1.45,
      "FIP Rules of Padel: 1.35 to 1.45 m back from 2.54 m onto a hard surface",
    ),
  },
  squash: {
    drop: 2.54,
    rise: AutoMovieArchetypeBand.metres(
      0.25 * 2.54,
      0.3 * 2.54,
      "WSF, double-yellow ball: 25 to 30 % back from 254 cm at 45 degrees Celsius",
    ),
  },
};
