import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelPhysics,
} from "@automovie/interface";

import type { AutoMovieArchetypeSphericalBall } from "../../models/sport/equipment/AutoMovieArchetypeSphericalBall";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/** The middle of the heights a rule lets a dropped ball come back to, metres. */
const rebound = (drop: number, lowest: number, highest: number) =>
  ({
    type: "rebound",
    drop,
    rise: scaled<AutoMovieArchetypeSphericalBall.Dimension>(
      0.5,
      sum(lowest, highest),
    ),
  }) as const;

/**
 * Contact measurements and nominal rule profiles.
 *
 * A rebound is stated as its rule's drop height and the band of heights it
 * admits. FIBA 2.4 drops the basketball 1.8 m and takes 1.035 to 1.085 m back;
 * ITF Rules of Tennis, Appendix I, drops the tennis ball 254 cm onto a rigid
 * base and takes 135 to 147 cm back; the FIFA Quality Programme drops the
 * football 2 m and takes 1.35 to 1.65 m back. ITTF Technical Leaflet T3 (2018)
 * drops the table tennis ball 305 mm onto a steel block and takes 240 to 265 mm
 * back; the FIP drops the padel ball 2.54 m onto a hard surface and takes 1.35
 * to 1.45 m back; the WSF drops the double-yellow squash ball 254 cm and takes
 * 25 to 30 % back at its 45 degree playing temperature. The cricket ball's and
 * the field hockey ball's are measured: 0.609 and 0.653 dropped 1.5 m onto
 * steel (Haron and Ismail 2012, IOP Conf. Ser.: Mater. Sci. Eng. 36 012038,
 * table 3). The basketball's rubber slides as rubber on dry concrete, an
 * outdoor court; the tennis ball's felt slides on a hard court's medium pace
 * rating.
 */
export const SPHERICAL_BALL_CONTACTS: Readonly<
  Partial<
    Record<
      AutoMovieArchetypeSphericalBall.Kind,
      IAutoMovieModelDeclaration.INode<
        Pick<IAutoMovieModelPhysics, "rests" | "restitution">,
        AutoMovieArchetypeSphericalBall.Dimension
      >
    >
  >
> = {
  basketball: { rests: "rubber", restitution: rebound(1.8, 1.035, 1.085) },
  tennis: { rests: "felt", restitution: rebound(2.54, 1.35, 1.47) },
  football: { restitution: rebound(2, 1.35, 1.65) },
  tableTennis: { restitution: rebound(0.305, 0.24, 0.265) },
  padel: { restitution: rebound(2.54, 1.35, 1.45) },
  squash: { restitution: rebound(2.54, 0.25 * 2.54, 0.3 * 2.54) },
  cricket: { restitution: 0.609 },
  fieldHockey: { restitution: 0.653 },
};
