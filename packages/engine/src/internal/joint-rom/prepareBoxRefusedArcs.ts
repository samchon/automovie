import type {
  IAutoMovieAngleRange,
  IAutoMovieBoxExcludedSwivels,
  IAutoMovieJointConstraint,
  IAutoMovieRestFrame,
  IAutoMovieSwivelArcs,
} from "@automovie/interface";

import { AutoMovieEngineRomTolerance } from "../../rom/AutoMovieEngineRomTolerance";
import { AutoMovieEngineSwivelArcs } from "../../kinematics/AutoMovieEngineSwivelArcs";
import { AutoMovieEngineSwivelJointReadings } from "../../kinematics/AutoMovieEngineSwivelJointReadings";

/**
 * Prepare the arcs of swivels a joint's three-angle box provably refuses in each of the
 * two charts `decomposeJointRotationOnBasis` chooses between, for a joint whose
 * bone-local rotation is a fixed rotation turned about a fixed axis by the
 * swivel (the chain root of `hingedArmSwivel.pose`), as `boxExcludedSwivels`
 * states them: each clinical bound is a sinusoid of the swivel
 * (`AutoMovieEngineSwivelJointReadings.prepareBounds`; Tolani, Goswami and Badler 2000, section
 * 3.2.3), refused on the arc where it exceeds `MARGIN` (`AutoMovieEngineSwivelArcs.above`), an
 * abduction ceiling that rises with flexion at its highest
 * (`AutoMovieEngineSwivelJointReadings.interval`). A swing cone (`swingDeg`) couples flexion
 * and abduction, so its boundary is no sinusoid's root: it is refused on each
 * one-degree piece of the turn where its closed-form bound over the piece
 * certainly exceeds it (`AutoMovieEngineSwivelJointReadings.prepareConeExceeded`), the only limit
 * read piece by piece. The pieces are found by halving the turn: an interval
 * the cone certainly exceeds is refused whole and one it certainly stays within
 * (`AutoMovieEngineSwivelJointReadings.prepareConeWithin`) holds none, so only the pieces near the
 * cone's boundary are read one by one.
 * Parameter props: The joint; `joint` is not read.
 * Returns: A reader of each chart's merged refused arcs, degrees, the principal
 * chart first, from the joint's rotation by swivel; every swivel where they
 * cover a turn; none for an unconstrained joint or one gated by swing and
 * twist, whose box no chart reads.
 */
export function prepareBoxRefusedArcs(
  props: Omit<IAutoMovieBoxExcludedSwivels.IProps, "rotation">,
): (
  rotation: IAutoMovieBoxExcludedSwivels.IProps["rotation"],
) => [IRefused, IRefused] {
  const constraint: IAutoMovieJointConstraint | null = props.constraint;
  if (
    constraint === null ||
    (constraint.swingTwist !== undefined && constraint.swingTwist !== null)
  )
    return (): [IRefused, IRefused] => [[], []];
  const read: (
    rotation: IAutoMovieBoxExcludedSwivels.IProps["rotation"],
  ) => IReading = AutoMovieEngineSwivelJointReadings.prepareOf(props.basis);
  const coneOf: (
    reading: IReading,
  ) => AutoMovieEngineSwivelJointReadings.ICone | null =
    AutoMovieEngineSwivelJointReadings.prepareCone(constraint, props.frame);
  const principal: IChart = prepareChart(constraint, props.frame, false);
  const alternate: IChart = prepareChart(constraint, props.frame, true);
  return (
    rotation: IAutoMovieBoxExcludedSwivels.IProps["rotation"],
  ): [IRefused, IRefused] => {
    const reading: IReading = read(rotation);
    const cone: AutoMovieEngineSwivelJointReadings.ICone | null =
      coneOf(reading);
    return [principal(reading, cone), alternate(reading, cone)];
  };
}

/**
 * One chart's refused arcs of a reading and its cone.
 */
type IChart = (
  reading: IReading,
  cone: AutoMovieEngineSwivelJointReadings.ICone | null,
) => IRefused;

/**
 * Prepare one chart of a box: each limited axis with its bounds.
 */
function prepareChart(
  constraint: IAutoMovieJointConstraint,
  frame: IAutoMovieRestFrame | undefined,
  alternate: boolean,
): IChart {
  const axes: ((reading: IReading) => IAutoMovieSwivelArcs.ISinusoid[])[] =
    AutoMovieEngineSwivelJointReadings.AXES.flatMap(
      (
        axis: AutoMovieEngineSwivelJointReadings.Axis,
      ): ((reading: IReading) => IAutoMovieSwivelArcs.ISinusoid[])[] => {
        const range: IAutoMovieAngleRange | null =
          AutoMovieEngineSwivelJointReadings.interval(constraint, axis);
        if (range === null) return [];
        const bounds: (
          source: AutoMovieEngineSwivelJointReadings.ReadInput,
        ) => IAutoMovieSwivelArcs.ISinusoid[] =
          AutoMovieEngineSwivelJointReadings.prepareBounds(
            AutoMovieEngineSwivelJointReadings.rig(range, frame?.[axis]),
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
    cone: AutoMovieEngineSwivelJointReadings.ICone | null,
  ): IRefused => {
    const arcs: IAutoMovieSwivelArcs.IArc[] = [];
    for (const bounds of axes)
      for (const bound of bounds(reading)) {
        const arc: IAutoMovieSwivelArcs.IArc | "all" | null =
          AutoMovieEngineSwivelArcs.above(bound, MARGIN);
        if (arc === "all") return "all";
        if (arc !== null) arcs.push(arc);
      }
    if (cone === null) return AutoMovieEngineSwivelArcs.union(arcs);
    const covered: (low: number, high: number) => boolean =
      AutoMovieEngineSwivelArcs.prepareCovers(
        AutoMovieEngineSwivelArcs.union(arcs),
      );
    const exceeded: (low: number, high: number) => boolean =
      AutoMovieEngineSwivelJointReadings.prepareConeExceeded(
        cone,
        alternate,
        MARGIN,
      );
    const within: (low: number, high: number) => boolean =
      AutoMovieEngineSwivelJointReadings.prepareConeWithin(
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
    return AutoMovieEngineSwivelArcs.union([...arcs, ...refine(0, TURN)]);
  };
}

/**
 * One chart's merged refused arcs, or every swivel.
 */
type IRefused = IAutoMovieSwivelArcs.IArc[] | "all";

/**
 * A joint's three angles as the swivel reads them (`AutoMovieEngineSwivelJointReadings.prepareOf`).
 */
type IReading = Record<AutoMovieEngineSwivelJointReadings.Axis, AutoMovieEngineSwivelJointReadings.IRead>;

/**
 * The piece of swivels, degrees, a cone's refusal is read over: the sweep's
 * step (`hingedArmSwivel.STEP`), over which the sinusoids' ranges stay tight.
 */
const PIECE: number = 1;

/**
 * A full turn of swivels, degrees.
 */
const TURN: number = 360;

/**
 * How far past a bound, in sine or projected units, a reading must lie to be
 * refused: the joints' tolerance (`AutoMovieEngineRomTolerance`) in radians, past the
 * rounding of every step and the decomposition's gimbal band.
 */
const MARGIN: number = (AutoMovieEngineRomTolerance * Math.PI) / 180;
