import type { IAutoMovieModelPhysics } from "@automovie/interface";

import type { AutoMovieArchetypeSphericalBall } from "../../models/sport/equipment/AutoMovieArchetypeSphericalBall";
import { SPHERICAL_BALL_GREEN } from "./SPHERICAL_BALL_GREEN";
import { SPHERICAL_BALL_THIN_SHELL } from "./SPHERICAL_BALL_THIN_SHELL";

/**
 * Each kind's measured contact data.
 *
 * Restitution is the square root of a rule's rebound over its drop height, at
 * the midpoint of its band: FIBA 2.4 drops the basketball 1.8 m and takes 1.035
 * to 1.085 m back; ITF Rules of Tennis, Appendix I, drops the tennis ball 254
 * cm onto a rigid base and takes 135 to 147 cm back; the FIFA Quality Programme
 * drops the football 2 m and takes 1.35 to 1.65 m back. ITTF Technical Leaflet
 * T3 (2018) drops the table tennis ball 305 mm onto a steel block and takes 240
 * to 265 mm back; the FIP drops the padel ball 2.54 m onto a hard surface and
 * takes 1.35 to 1.45 m back; the WSF drops the double-yellow squash ball 254 cm
 * and takes 25 to 30 % back at its 45 degree playing temperature. The cricket
 * ball's and the field hockey ball's are measured: 0.609 and 0.653 dropped 1.5
 * m onto steel (Haron and Ismail 2012, IOP Conf. Ser.: Mater. Sci. Eng. 36
 * 012038, table 3). The basketball's rubber slides as rubber on dry concrete,
 * an outdoor court; the tennis ball's felt slides on a hard court's medium pace
 * rating. An inflated ball and a celluloid one are thin shells.
 */
export const SPHERICAL_BALL_CONTACTS: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeSphericalBall.Kind,
      Pick<IAutoMovieModelPhysics, "rests" | "restitution" | "outcome">
    >
  >
> = {
  basketball: {
    rests: "rubber",
    restitution: Math.sqrt(1.06 / 1.8),
    outcome: { gyration: SPHERICAL_BALL_THIN_SHELL },
  },
  tennis: { rests: "felt", restitution: Math.sqrt(1.41 / 2.54) },
  golf: { outcome: { rolling: SPHERICAL_BALL_GREEN } },
  football: {
    restitution: Math.sqrt(1.5 / 2),
    outcome: { gyration: SPHERICAL_BALL_THIN_SHELL },
  },
  tableTennis: {
    restitution: Math.sqrt(0.2525 / 0.305),
    outcome: { gyration: SPHERICAL_BALL_THIN_SHELL },
  },
  futsal: { outcome: { gyration: SPHERICAL_BALL_THIN_SHELL } },
  volleyball: { outcome: { gyration: SPHERICAL_BALL_THIN_SHELL } },
  handball: { outcome: { gyration: SPHERICAL_BALL_THIN_SHELL } },
  padel: { restitution: Math.sqrt(1.4 / 2.54) },
  squash: { restitution: Math.sqrt(0.275) },
  cricket: { restitution: 0.609 },
  fieldHockey: { restitution: 0.653 },
};
