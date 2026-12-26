import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";
import { fitCurve } from "../curve-writing/fitCurve";
import { fitTurning } from "../curve-writing/fitTurning";
import { joinInstants } from "../curve-writing/joinInstants";
import type { IPasses } from "../leg-solving/IPasses";
import type { IMassState } from "./IMassState";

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
  readonly shortest?: number;
  readonly tell: IPasses["tell"];
}): IAutoMovieStagingResult<AutoMovieKinematicsMassMovement.IApplied> {
  const { relation, gravity, fall, tolerance, shortest = 0, tell } = props;
  const { seconds, read } = joinInstants(props.seconds, props.read);
  const first: IAutoMovieStagingResult<IMassState> = read(seconds[0]!, "right");
  if (!first.success) return first;
  const { mass } = first.value;
  const at: IAutoMovieStagingResult<IAutoMovieStagedCurve> = fitCurve({
    kind: "place",
    seconds,
    read: (second, side) => {
      const one: IAutoMovieStagingResult<IMassState> = read(second, side);
      if (!one.success) return one;
      const { centre, velocity } = one.value;
      return {
        success: true,
        value: {
          values: Float64Array.of(centre.x, centre.y, centre.z),
          rates: Float64Array.of(velocity.x, velocity.y, velocity.z),
        },
      };
    },
    tolerance,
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
  return {
    success: true,
    value: {
      statement: relation,
      force: mapPieces(at.value, ([, , square, cube], component) => [
        mass * (pull[component]! - 2 * square),
        -6 * mass * cube,
        0,
        0,
      ]),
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
