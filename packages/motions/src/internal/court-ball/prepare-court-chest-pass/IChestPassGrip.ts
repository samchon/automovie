import type {
  AutoMovieHumanSide,
  IAutoMovieQuaternion,
} from "@automovie/interface";

/** A shared grip attitude expressed in the lead hand's entered palm axes. */
export interface IChestPassGrip {
  prop: string;
  side: AutoMovieHumanSide;
  rotation: (palm: IAutoMovieQuaternion) => IAutoMovieQuaternion;
}
