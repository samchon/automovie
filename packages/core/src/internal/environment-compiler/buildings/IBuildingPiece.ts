import type {
  IAutoMovieBuiltElement,
  IAutoMovieModel,
} from "@automovie/interface";

/** One visible member of a building in the building's own names. */
export interface IBuildingPiece extends Omit<IAutoMovieBuiltElement, "model"> {
  /** What it looks like. */
  readonly look: IAutoMovieModel;

  /** Whether someone takes hold of it, as a door's leaf. */
  readonly prop: boolean;
}
