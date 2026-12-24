import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelPhysics,
} from "@automovie/interface";

import type { AutoMovieArchetypeSphericalBall } from "../../models/sport/equipment/AutoMovieArchetypeSphericalBall";

/**
 * What each kind rests on the ground with, and the bounce of a kind whose rule
 * states none; `BALL_BUILD_REBOUNDS` holds the rules' own.
 *
 * The cricket ball's and the field hockey ball's bounce are measured: 0.609 and
 * 0.653 dropped 1.5 m onto steel (Haron and Ismail 2012, IOP Conf. Ser.: Mater.
 * Sci. Eng. 36 012038, table 3). The basketball's rubber slides as rubber on dry
 * concrete, an outdoor court; the tennis ball's felt slides on a hard court's
 * medium pace rating.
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
  basketball: { rests: "rubber" },
  tennis: { rests: "felt" },
  cricket: { restitution: 0.609 },
  fieldHockey: { restitution: 0.653 },
};
