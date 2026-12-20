import type { AutoMovieGeometryKinematicsOperations } from "@automovie/geometry";
type IDistalEndSwivelReadingsProps = AutoMovieGeometryKinematicsOperations.IDistalEndSwivelReadingsProps;

export interface IDistalEndSwivelArcsProps
  extends IDistalEndSwivelReadingsProps {
  /**
   * How far past a bound, in sine or projected units, a reading must lie to
   * be refused; negative keeps the result strictly inside.
   */
  margin: number;
}
