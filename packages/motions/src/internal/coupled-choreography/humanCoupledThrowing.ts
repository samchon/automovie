import type {
  AutoMovieHumanoidRegion,
  IAutoMovieMotionHumanCoupled,
  IAutoMovieMotionHumanMutual,
} from "@automovie/interface";
import { HUMAN_COUPLED_FULCRUMS } from "./HUMAN_COUPLED_FULCRUMS";
import { HUMAN_COUPLED_ON } from "./HUMAN_COUPLED_ON";

/**
 * One person throws another: the thrower grips (`clinch`), the thrown answers
 * the pull (`perturb`). Timing is the clinch's and the force input's
 * (`clinch`, `AutoMovieMotionHumanForce`); no timing of its own
 * (provisional); a
 * judo or wrestling throw.
 */
export const humanCoupledThrowing: IAutoMovieMotionHumanMutual<
  IAutoMovieMotionHumanCoupled.IThrow,
  Throwing
> = {
  name: "throw",
  roles: ["thrower", "thrown"],
  act: (
    role: ThrowingRole,
    params: IAutoMovieMotionHumanCoupled.IThrow,
    cast: Readonly<Record<CastEntryItem3, string>>,
  ): IAutoMovieMotionHumanMutual.IAct => {
    const fulcrum: AutoMovieHumanoidRegion =
      HUMAN_COUPLED_FULCRUMS[params?.kind ?? "seoiNage"];
    return role === "thrower"
      ? {
          name: "clinch",
          params: {
            partner: cast.thrown,
            grip: "collarSleeve",
            ...(params?.hold === undefined ? {} : { hold: params.hold }),
            under: { fulcrum, on: HUMAN_COUPLED_ON },
          },
        }
      : {
          name: "perturb",
          params: {
            outcome: params?.outcome ?? "thrown",
            by: cast.thrower,
            fulcrum,
            on: HUMAN_COUPLED_ON,
          },
        };
  },
};

/**
 * The alternatives of `CastEntryItem3`'s site.
 */
type CastEntryItem3 = "thrower" | "thrown";

/**
 * The alternatives of `ThrowingRole`'s site.
 */
type ThrowingRole = "thrower" | "thrown";

/**
 * The alternatives of `Throwing`'s site.
 */
type Throwing = "thrower" | "thrown";
