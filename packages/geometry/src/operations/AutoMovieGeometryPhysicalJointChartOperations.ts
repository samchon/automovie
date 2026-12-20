import { prepareJointChartCompose as internalPrepareJointChartCompose } from "../internal/physical-joint-chart/prepareJointChartCompose";
import { prepareJointChartNearest as internalPrepareJointChartNearest } from "../internal/physical-joint-chart/prepareJointChartNearest";

/** Shared physical joint chart operations. */
export namespace AutoMovieGeometryPhysicalJointChartOperations {
  export const prepareJointChartCompose = internalPrepareJointChartCompose;
  export const prepareJointChartNearest = internalPrepareJointChartNearest;
}
