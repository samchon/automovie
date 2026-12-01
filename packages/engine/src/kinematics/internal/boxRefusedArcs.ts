import type {
  IAutoMovieAngleRange,
  IAutoMovieBoxExcludedSwivels,
  IAutoMovieJointConstraint,
  IAutoMovieSwivelArcs,
} from "@automovie/interface";

import { AutoMovieEngineRomTolerance } from "../../rom/AutoMovieEngineRomTolerance";
import { AutoMovieEngineSwivelArcs } from "../AutoMovieEngineSwivelArcs";
import { AutoMovieEngineSwivelJointReadings } from "../AutoMovieEngineSwivelJointReadings";

/*
 * The arcs of swivels a joint's three-angle box provably refuses in each of the
 * two charts `decomposeJointRotationOnBasis` chooses between, for a joint whose
 * bone-local rotation is a fixed rotation turned about a fixed axis by the
 * swivel (the chain root of `hingedArmSwivel.pose`), as `boxExcludedSwivels`
 * states them: each clinical bound is a sinusoid of the swivel
 * (`AutoMovieEngineSwivelJointReadings.bounds`; Tolani, Goswami and Badler 2000, section
 * 3.2.3), refused on the arc where it exceeds `MARGIN` (`AutoMovieEngineSwivelArcs.above`), an
 * abduction ceiling that rises with flexion at its highest
 * (`AutoMovieEngineSwivelJointReadings.interval`). A swing cone (`swingDeg`) couples flexion
 * and abduction, so its boundary is no sinusoid's root: it is refused on each
 * one-degree piece of the turn where its closed-form bound over the piece
 * certainly exceeds it (`AutoMovieEngineSwivelJointReadings.coneExceeded`), the only limit
 * read piece by piece. The pieces are found by halving the turn: an interval
 * the cone certainly exceeds is refused whole and one it certainly stays within
 * (`AutoMovieEngineSwivelJointReadings.coneWithin`) holds none, so only the pieces near the
 * cone's boundary are read one by one.
 * Parameter props: The joint and its rotation by swivel; `joint` is not read.
 * Returns: Each chart's merged refused arcs, degrees, the principal chart
 * first; every swivel where they cover a turn; none for an unconstrained
 * joint or one gated by swing and twist, whose box no chart reads.
 */
export function boxRefusedArcs(
  props: IAutoMovieBoxExcludedSwivels.IProps,
): [IRefused, IRefused] {
  const supplied: IAutoMovieJointConstraint | null = props.constraint;
  if (
    supplied === null ||
    (supplied.swingTwist !== undefined && supplied.swingTwist !== null)
  )
    return [[], []];
  // A hoisted function declaration does not see the narrowing above.
  const constraint: IAutoMovieJointConstraint = supplied;
  const reading: IReading = AutoMovieEngineSwivelJointReadings.of(
    props.basis,
    props.rotation,
  );
  const cone: AutoMovieEngineSwivelJointReadings.ICone | null =
    AutoMovieEngineSwivelJointReadings.cone(constraint, props.frame, reading);
  function chart(alternate: boolean): IRefused {
    const arcs: IAutoMovieSwivelArcs.IArc[] = [];
    for (const axis of AutoMovieEngineSwivelJointReadings.AXES) {
      const range: IAutoMovieAngleRange | null =
        AutoMovieEngineSwivelJointReadings.interval(constraint, axis);
      if (range === null) continue;
      for (const bound of AutoMovieEngineSwivelJointReadings.bounds(
        reading[axis],
        AutoMovieEngineSwivelJointReadings.rig(range, props.frame?.[axis]),
        alternate,
      )) {
        const arc: IAutoMovieSwivelArcs.IArc | "all" | null =
          AutoMovieEngineSwivelArcs.above(bound, MARGIN);
        if (arc === "all") return "all";
        if (arc !== null) arcs.push(arc);
      }
    }
    if (cone !== null) {
      const coupled: AutoMovieEngineSwivelJointReadings.ICone = cone;
      const axes: IRefused = AutoMovieEngineSwivelArcs.union(arcs);
      // The cone's refused pieces by interval bisection on the piece grid
      // (branch and bound, Moore 1966, "Interval Analysis"): an interval the
      // axes refuse already is left, one the cone certainly exceeds is refused
      // whole, one it certainly stays within holds no refused piece, and any
      // other is halved down to single pieces. Every bound over an interval
      // holds over each of its pieces, so the refused pieces are exactly the
      // grid's.
      function refine(low: number, high: number): void {
        if (AutoMovieEngineSwivelArcs.covers(axes, low, high)) return;
        if (
          AutoMovieEngineSwivelJointReadings.coneExceeded(
            coupled,
            low,
            high,
            alternate,
            MARGIN,
          )
        ) {
          arcs.push({ from: low, to: high });
          return;
        }
        if (
          high - low <= PIECE ||
          AutoMovieEngineSwivelJointReadings.coneWithin(
            coupled,
            low,
            high,
            alternate,
            MARGIN,
          )
        )
          return;
        const middle: number =
          low + PIECE * Math.floor((high - low) / (2 * PIECE));
        refine(low, middle);
        refine(middle, high);
      }
      refine(0, TURN);
    }
    return AutoMovieEngineSwivelArcs.union(arcs);
  }
  return [chart(false), chart(true)];
}

/*
 * One chart's merged refused arcs, or every swivel.
 */
type IRefused = IAutoMovieSwivelArcs.IArc[] | "all";

/*
 * A joint's three angles as the swivel reads them (`AutoMovieEngineSwivelJointReadings.of`).
 */
type IReading = Record<AutoMovieEngineSwivelJointReadings.Axis, AutoMovieEngineSwivelJointReadings.IRead>;

/*
 * The piece of swivels, degrees, a cone's refusal is read over: the sweep's
 * step (`hingedArmSwivel.STEP`), over which the sinusoids' ranges stay tight.
 */
const PIECE: number = 1;

/*
 * A full turn of swivels, degrees.
 */
const TURN: number = 360;

/*
 * How far past a bound, in sine or projected units, a reading must lie to be
 * refused: the joints' tolerance (`AutoMovieEngineRomTolerance`) in radians, past the
 * rounding of every step and the decomposition's gimbal band.
 */
const MARGIN: number = (AutoMovieEngineRomTolerance * Math.PI) / 180;
