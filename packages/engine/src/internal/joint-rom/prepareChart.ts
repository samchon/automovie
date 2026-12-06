import type { IAutoMovieAngleRange, IAutoMovieJointConstraint, IAutoMovieRestFrame, IAutoMovieSwivelArcs } from "@automovie/interface";
import type { IChart } from "./IChart";
import type { IRefused } from "./IRefused";
import type { IReading } from "./IReading";
import { PIECE } from "./PIECE";
import { TURN } from "./TURN";
import { MARGIN } from "./MARGIN";
import { SWIVEL_READING_AXES } from "../kinematics/swivel-readings/SWIVEL_READING_AXES";
import type { SwivelReadingAxis } from "../kinematics/swivel-readings/SwivelReadingAxis";
import { swivelReadingInterval } from "../kinematics/swivel-readings/swivelReadingInterval";
import type { SwivelReadInput } from "../kinematics/swivel-readings/SwivelReadInput";
import { prepareSwivelReadingBounds } from "../kinematics/swivel-readings/prepareSwivelReadingBounds";
import { swivelReadingRig } from "../kinematics/swivel-readings/swivelReadingRig";
import type { ISwivelReadingCone } from "../kinematics/swivel-readings/ISwivelReadingCone";
import { arcAboveMargin } from "../swivel-arcs/arcAboveMargin";
import { unionArcs } from "../swivel-arcs/unionArcs";
import { prepareArcsCover } from "../swivel-arcs/prepareArcsCover";
import { prepareSwivelConeExceeded } from "../kinematics/swivel-readings/prepareSwivelConeExceeded";
import { prepareSwivelConeWithin } from "../kinematics/swivel-readings/prepareSwivelConeWithin";

/*
 * Prepare one chart of a box: each limited axis with its bounds.
 */
export function prepareChart(
  constraint: IAutoMovieJointConstraint,
  frame: IAutoMovieRestFrame | undefined,
  alternate: boolean,
): IChart {
  const axes: ((reading: IReading) => IAutoMovieSwivelArcs.ISinusoid[])[] =
    SWIVEL_READING_AXES.flatMap(
      (
        axis: SwivelReadingAxis,
      ): ((reading: IReading) => IAutoMovieSwivelArcs.ISinusoid[])[] => {
        const range: IAutoMovieAngleRange | null =
          swivelReadingInterval(constraint, axis);
        if (range === null) return [];
        const bounds: (
          source: SwivelReadInput,
        ) => IAutoMovieSwivelArcs.ISinusoid[] =
          prepareSwivelReadingBounds(
            swivelReadingRig(range, frame?.[axis]),
            alternate,
          );
        return [
          axis === "flexion"
            ? (reading: IReading): IAutoMovieSwivelArcs.ISinusoid[] =>
                bounds(reading.flexion)
            : axis === "abduction"
              ? (reading: IReading): IAutoMovieSwivelArcs.ISinusoid[] =>
                  bounds(reading.abduction)
              : (reading: IReading): IAutoMovieSwivelArcs.ISinusoid[] =>
                  bounds(reading.twist),
        ];
      },
    );
  return (
    reading: IReading,
    cone: ISwivelReadingCone | null,
  ): IRefused => {
    const arcs: IAutoMovieSwivelArcs.IArc[] = [];
    for (const bounds of axes)
      for (const bound of bounds(reading)) {
        const arc: IAutoMovieSwivelArcs.IArc | "all" | null =
          arcAboveMargin(bound, MARGIN);
        if (arc === "all") return "all";
        if (arc !== null) arcs.push(arc);
      }
    if (cone === null) return unionArcs(arcs);
    const covered: (low: number, high: number) => boolean =
      prepareArcsCover(
        unionArcs(arcs),
      );
    const exceeded: (low: number, high: number) => boolean =
      prepareSwivelConeExceeded(
        cone,
        alternate,
        MARGIN,
      );
    const within: (low: number, high: number) => boolean =
      prepareSwivelConeWithin(
        cone,
        alternate,
        MARGIN,
      );

    // The cone's refused pieces by interval bisection on the piece grid
    // (branch and bound, Moore 1966, "Interval Analysis"): an interval the
    // axes refuse already is left, one the cone certainly exceeds is refused
    // whole, one it certainly stays within holds no refused piece, and any
    // other is halved down to single pieces. Every bound over an interval
    // holds over each of its pieces, so the refused pieces are exactly the
    // grid's.
    function refine(low: number, high: number): IAutoMovieSwivelArcs.IArc[] {
      if (covered(low, high)) return [];
      if (exceeded(low, high)) return [{ from: low, to: high }];
      if (high - low <= PIECE || within(low, high)) return [];
      const middle: number =
        low + PIECE * Math.floor((high - low) / (2 * PIECE));
      return [...refine(low, middle), ...refine(middle, high)];
    }
    return unionArcs([...arcs, ...refine(0, TURN)]);
  };
}
