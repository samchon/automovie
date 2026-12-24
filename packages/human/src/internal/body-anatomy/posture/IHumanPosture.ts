import type { IAutoMovieHumanPosture } from "@automovie/interface";

/** The posture in which a person is drawn, with every angle. Degrees. */
export interface IHumanPosture extends
  Required<Pick<IAutoMovieHumanPosture, "shoulderAbduction" | "elbowFlexion" | "hipAbduction">> {
  readonly fingers: Required<NonNullable<IAutoMovieHumanPosture["fingers"]>>;
  readonly thumb: Required<NonNullable<IAutoMovieHumanPosture["thumb"]>>;
}
