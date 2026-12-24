import type { AutoMovieGeometryKinematicsOperations } from "../../operations/AutoMovieGeometryKinematicsOperations";
export interface IDistalEndSwivelArcsProps
  extends IDistalEndSwivelReadingsProps {
  /**
   * How far past a bound, in sine or projected units, a reading must lie to
   * be refused; negative keeps the result strictly inside.
   */
  margin: number;
}

type IDistalEndSwivelReadingsProps = AutoMovieGeometryKinematicsOperations.IDistalEndSwivelReadingsProps;
