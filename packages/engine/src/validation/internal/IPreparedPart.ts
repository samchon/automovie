import type {
  IAutoMovieSceneCollision,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

/*
 * A finite world box prepared once for this part.
 */
export interface IPreparedPart {
  /*
   * Borrowed evaluated geometry and stable path.
   */
  source: IAutoMovieSceneCollision.IPart;
  /*
   * Conservative box used only to reject candidate pairs.
   */
  bounds: IAutoMovieSubjectBox;
  /*
   * Native-query precision margin in metres at this coordinate scale.
   */
  margin: number;
}
