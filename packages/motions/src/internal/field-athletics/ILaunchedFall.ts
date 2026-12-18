import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanBinding,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanOperand,
} from "@automovie/interface";
import type { LaunchedFallInstant } from "./LaunchedFallInstant";

/** A push into a turning flight that ends on the body. */
export interface ILaunchedFall
  extends Pick<
    IAutoMovieMotionHumanFlight.IRotate,
    "turns" | "shape" | "land" | "landingPlacement"
  > {
  /** The action's family. */
  family: NonNullable<IAutoMovieMotionHumanBinding["family"]>;

  /** The pushing feet. */
  feet: "both" | AutoMovieHumanSide;

  /** Seconds of the push. */
  push: number;

  /** The launch. */
  launch: IAutoMovieMotionHumanFlight.ILaunch;

  /** Seconds after the arrival. */
  settle: number;

  /** Whether the arrival states its own touchdown. */
  arrives?: true;

  /** What happens as the body arrives. */
  arrival: readonly IAutoMovieMotionHumanOperand<LaunchedFallInstant>[];
}
