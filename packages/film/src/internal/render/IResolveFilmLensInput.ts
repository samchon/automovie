import type {
  IAutoMovieCameraIntent,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Input for resolving camera lens depth-of-field parameters at one shot second. */
export interface IResolveFilmLensInput {
  /** Directorial camera intent carrying fNumber, focus, and optional focusPull. */
  readonly intent: Pick<
    IAutoMovieCameraIntent,
    "focus" | "focusPull" | "fNumber"
  >;
  /** World camera position in metres at the sampled instant. */
  readonly cameraPosition: IAutoMovieVector3;
  /** World camera forward direction vector at the sampled instant (need not be pre-normalized). */
  readonly cameraForward: IAutoMovieVector3;
  /** Shot-local time in seconds. */
  readonly shotSecond: number;
}
