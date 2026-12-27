import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { fitTurning } from "../curve-writing/fitTurning";
import { joinInstants } from "../curve-writing/joinInstants";
import { stagingFinding } from "../finding-placing/stagingFinding";
import type { IPasses } from "../leg-solving/IPasses";
import type { IMassState } from "./IMassState";
import { fitMassWay } from "./fitMassWay";

/**
 * Tell with which force a thing on a known way lies on what bears it.
 *
 * Its way fixes how it is accelerated, so the bearer gives that and the weight, and gets the
 * opposite. The force is taken from the curve that its centre is written as, and the moment
 * from that of its turning, so neither is measured between two seconds.
 *
 * @param props.relation The relation by which it hangs on the bearer.
 * @param props.seconds Begin, bends and end of the time that is asked.
 * @param props.read Reads the mass of the thing with all that lies on it.
 * @param props.tell Takes a finding without a place.
 */
export function forceOfBurden(props: {
  readonly relation: number;
  readonly seconds: readonly number[];
  readonly read: (
    second: number,
    side: AutoMovieCompilerSide,
  ) => IAutoMovieStagingResult<IMassState>;
  readonly gravity: IAutoMovieVector3;
  readonly fall: number;
  readonly tolerance: number;
  readonly contacts?: readonly AutoMovieKinematicsMassMovement.IContact[];
  readonly shortest?: number;
  readonly tell: IPasses["tell"];
}): IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IApplied> {
  const { relation, gravity, fall, tolerance, shortest = 0, tell } = props;
  const { seconds, read: sample } = joinInstants(props.seconds, props.read);
  const first: IAutoMovieStagingResult<IMassState> = sample(
    seconds[0]!,
    "right",
  );
  if (!first.success) return first;
  const { mass } = first.value;
  let changes = false;
  const read: typeof sample = (second, side) => {
    const result = sample(second, side);
    if (result.success && result.value.mass !== mass) changes = true;
    return result;
  };
  const at: IAutoMovieStagingResult<IAutoMovieStagedCurve> = fitMassWay({
    ...props,
    seconds,
    read,
    shortest,
    name: "The mass of a thing that is borne",
    tell,
  });
  if (!at.success) return at;
  const turning: IAutoMovieStagingResult<IAutoMovieStagedCurve> = fitTurning(
    seconds,
    read,
    fall,
    tolerance,
    tell,
    shortest,
  );
  if (!turning.success) return turning;
  const pull: readonly number[] = [gravity.x, gravity.y, gravity.z];
  const force = mapPieces(at.value, ([, , square, cube], component) => [
    mass * (pull[component]! - 2 * square),
    -6 * mass * cube,
    0,
    0,
  ]);
  if (changes) {
    // A linearly changing fill times the linear acceleration of a cubic
    // centre is quadratic. With quadratic fill the product is still cubic.
    let told = false;
    for (let i = 1; i < force.times.length; ++i) {
      const start = force.times[i - 1]!;
      const end = force.times[i]!;
      const span = end - start;
      const weights: number[] = [];
      for (
        const t of
        [start, start + span / 2, end, start + span / 4, end - span / 4]
      ) {
        const found = sample(t, t === end ? "left" : "right");
        if (!found.success) return found;
        weights.push(found.value.mass);
      }
      const a = weights[0]!;
      const c = 2 * (weights[2]! - weights[1]! - (weights[1]! - a));
      const b = weights[2]! - a - c;
      for (const [index, u] of [0.25, 0.75].entries())
        if (!told && Math.abs(a + u * (b + u * c) - weights[index + 3]!) >
          64 * Number.EPSILON * Math.max(...weights)) {
          told = true;
          tell(stagingFinding({
            kind: "undecided", segments: [], value: start,
            expected: "A mass changing at most quadratically between bends",
            reason: `The mass borne by relation ${relation} changes faster than its force curve can follow. The quadratic through the ends and middle is used.`,
            fix: "Divide the fill into phases with a constant or linear change of mass.",
          }));
        }
      for (let axis = 0; axis < 3; ++axis) {
        const offset = 12 * (i - 1) + 4 * axis;
        const g = pull[axis]! - 2 * at.value.coefficients[offset + 2]!;
        const slope = -6 * at.value.coefficients[offset + 3]!;
        const linear = b / span;
        const square = c / span / span;
        force.coefficients.set(
          [
            a * g,
            linear * g + a * slope,
            square * g + linear * slope,
            square * slope,
          ],
          offset,
        );
      }
    }
  }
  return {
    success: true,
    value: {
      statement: relation,
      force,
      moment: mapPieces(turning.value, ([, linear, square, cube]) => [
        -linear,
        -2 * square,
        -3 * cube,
        0,
      ]),
      at: at.value,
    },
  };
}

type Four = readonly [number, number, number, number];

/** Write a curve whose cubics follow from those of another one. */
function mapPieces(
  curve: IAutoMovieStagedCurve,
  write: (piece: Four, component: number) => Four,
): IAutoMovieStagedCurve {
  const coefficients: Float64Array = new Float64Array(
    curve.coefficients.length,
  );
  for (let at: number = 0; at < coefficients.length; at += 4) {
    const [a, b, c, d] = curve.coefficients.subarray(at, at + 4);
    coefficients.set(write([a!, b!, c!, d!], (at / 4) % curve.width), at);
  }
  return { ...curve, coefficients };
}
