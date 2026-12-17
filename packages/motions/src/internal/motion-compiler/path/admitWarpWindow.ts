import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionWarp,
  IAutoMovieResult,
} from "@automovie/interface";

import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import type { IWarpWindow } from "./IWarpWindow";

/**
 * Read a warp's window and weights, or refuse a pair that cannot warp.
 *
 * @param context The performer.
 * @param phases The clock that names the instants.
 * @param props The opening instant, the landing instant and the mask.
 * @param path The operand's address, for the findings.
 * @returns The seconds and the mask, or a `parameter` finding for a landing no
 *   later than its opening, a weight outside [0, 1] or a turn slower than the
 *   travel it lands with.
 */
export function admitWarpWindow<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  props: {
    start: Instant;
    time: Instant;
    mask?: IAutoMovieMotionWarp.IMask;
  },
  path: string,
): IAutoMovieResult<IWarpWindow, IAutoMovieMotionError, null> {
  const clock: IAutoMovieResult<
    readonly [number, number],
    IAutoMovieMotionError,
    null
  > = readHumanValidation(context, (): readonly [number, number] => [
    phases.time(props.start),
    phases.time(props.time),
  ]);
  if (!clock.success) return clock;
  const [start, land]: readonly [number, number] = clock.value;
  if (!(land > start))
    return refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: `${path}.props.time`,
      value: land,
      feasible: {
        kind: "range",
        minimum: start,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: "a warp lands after its window opens",
      fix: "name a landing instant after the opening instant",
    }, context.offset + start);
  const mask: IAutoMovieMotionWarp.IMask | undefined = props.mask;
  const weights: readonly number[] = [
    ...(mask?.translation === undefined
      ? []
      : [mask.translation.x, mask.translation.y, mask.translation.z]),
    ...(mask?.rotation === undefined ? [] : [mask.rotation]),
  ];
  if (weights.some((weight: number): boolean => !(0 <= weight && weight <= 1)))
    return refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: `${path}.props.mask`,
      value: mask,
      reason: "a mask weighs each axis between none and all of the warp",
      fix: "give every translation and rotation weight in [0, 1]",
    }, context.offset + start);
  if (mask?.rotationRate !== undefined && !(mask.rotationRate >= 1))
    return refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: `${path}.props.mask.rotationRate`,
      value: mask.rotationRate,
      reason: "a turn cannot complete after the translation it lands with",
      fix: "give a rotation rate of 1 or more",
    }, context.offset + start);
  return { success: true, value: { start, land, mask } };
}
