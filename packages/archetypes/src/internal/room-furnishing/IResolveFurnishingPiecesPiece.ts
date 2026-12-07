import type {
  IAutoMovieFurnishingClearance,
  IAutoMovieFurnishingRelation,
  IAutoMovieModel,
  IAutoMoviePropBox,
} from "@automovie/interface";

/*
 * The related pieces the resolver places, the room it places them in and what
 * it returns.
 */
/**
 * One related piece with its measured rest box.
 */
export interface IResolveFurnishingPiecesPiece {
  /**
   * The piece's model.
   */
  model: IAutoMovieModel;

  /**
   * The model's measured rest box in its own frame, in metres.
   */
  bounds: IAutoMoviePropBox;

  /**
   * How the piece is placed.
   */
  place: IAutoMovieFurnishingRelation;

  /**
   * Floor rectangles the piece keeps clear.
   */
  clear?: readonly IAutoMovieFurnishingClearance[];
}
