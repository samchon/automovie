import { AutoMovieCoreVector3 } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanStep,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../human-refusal-diagnostics/refuseHumanMotion";
import { HUMAN_SHUFFLE_SEGMENT_TURN } from "../locomotion-shuffle/HUMAN_SHUFFLE_SEGMENT_TURN";
import type { IHumanShuffle } from "../locomotion-shuffle/IHumanShuffle";

/** The most elements an ECMAScript array holds. */
const ARRAY_LENGTH: number = 2 ** 32 - 1;

/** A stored heading segment's coefficients: a quintic on each of three axes. */
const SEGMENT_COEFFICIENTS: number = 3 * 6;

/**
 * Refuse steps that move nothing, repeat a part of a time, turn further than
 * their heading can be stored, or ask a pivot foot to travel or step.
 */
export function admitHumanShuffle<Instant extends string>(
  props: IAutoMovieMotionHumanStep.IShuffle<Instant>,
  shuffle: Pick<
    IHumanShuffle,
    "count" | "travel" | "turn" | "swap" | "airborne"
  >,
): IAutoMovieResult<undefined, IAutoMovieMotionError, null> {
  const moving: boolean = AutoMovieCoreVector3.length(shuffle.travel) > 0;
  if (!(Number.isInteger(shuffle.count) && shuffle.count >= 1))
    return refuseHumanMotion({
      kind: "parameter",
      axis: "count",
      value: shuffle.count,
      feasible: { kind: "range", minimum: 1, maximum: null, unit: "", whole: true },
      reason: `${shuffle.count} is not a whole number of steps`,
      fix: "give a whole number of steps of at least 1",
    });
  // The heading stores at least one segment per step, and one per
  // `HUMAN_SHUFFLE_SEGMENT_TURN` of each step's turn, each segment's quintic
  // over three axes in one array, which ECMAScript caps at 2^32 - 1 elements
  // (ECMA-262, Array exotic objects). This bounds representation, not memory.
  const steps: number = Math.floor(ARRAY_LENGTH / SEGMENT_COEFFICIENTS);
  if (shuffle.count > steps)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "count",
      value: shuffle.count,
      feasible: { kind: "range", minimum: 1, maximum: steps, unit: "", whole: true },
      reason: `${shuffle.count} steps need more heading segments than one track can store`,
      fix: "take fewer steps",
    });
  const segments: number = Math.floor(steps / shuffle.count);
  const most: number = segments * HUMAN_SHUFFLE_SEGMENT_TURN;
  if (Math.abs(shuffle.turn) > most)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "turn",
      value: shuffle.turn,
      feasible: { kind: "range", minimum: -most, maximum: most, unit: "deg" },
      reason: `${shuffle.count} steps of ${shuffle.turn} degrees need more heading segments than one track can store`,
      fix: "turn less in each step",
    });
  if (
    !moving &&
    shuffle.turn === 0 &&
    !shuffle.swap &&
    shuffle.airborne === undefined
  )
    return refuseHumanMotion({
      kind: "parameter",
      axis: "travel",
      value: props.travel,
      reason: "the step neither travels, turns, changes lead nor lands a foot",
      fix: "give a horizontal travel in metres, a turn or a new lead, or leave the feet to the base",
    });
  if (props.free === true && props.pivot === undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "free",
      value: true,
      reason: "only a step that turns on a pivot foot can leave the other foot free",
      fix: "name the pivot foot, or let the step move both feet",
    });
  if (props.pivot !== undefined && (moving || shuffle.swap))
    return refuseHumanMotion({
      kind: "parameter",
      axis: "pivot",
      value: props.pivot,
      reason: "a pivot foot turns in place, so its stance cannot travel or change lead",
      fix: "drop the pivot, or give no travel and keep the lead",
    });
  if (props.first !== undefined && props.first === props.pivot)
    return refuseHumanMotion({
      kind: "parameter",
      axis: "first",
      value: props.first,
      reason: "the pivot foot turns in place, so it cannot step first",
      fix: "step first with the foot that is not the pivot",
    });
  return { success: true, value: undefined };
}
