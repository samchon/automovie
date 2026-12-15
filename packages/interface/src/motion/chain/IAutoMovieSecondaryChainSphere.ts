import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";

/** A sphere the chain cannot enter, world metres. */
export interface IAutoMovieSecondaryChainSphere {
  /** The discriminator. */
  type: "sphere";

  /** The sphere's centre. */
  centre: IAutoMovieVector3;

  /** Its radius. */
  radius: number;
}
