import type {
  IAutoMovieSceneCollision,
  IAutoMovieSubjectBox,
} from "@automovie/interface";

import type { preparePhysicalGeometryQueries } from "../../physics/internal/preparePhysicalGeometryQueries";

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
  /* Raw bounds and reusable narrow-phase geometry of a solid part. */
  shape: preparePhysicalGeometryQueries.IPlacedShape | null;
  /*
   * Native-query precision margin in metres at this coordinate scale.
   */
  margin: number;
}
