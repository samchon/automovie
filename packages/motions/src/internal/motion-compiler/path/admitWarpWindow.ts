import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionWarp,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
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
  const weights: readonly (readonly [string, number | undefined])[] = [
    ["translation.x", mask?.translation?.x],
    ["translation.y", mask?.translation?.y],
    ["translation.z", mask?.translation?.z],
    ["rotation", mask?.rotation],
  ];
  for (const [field, weight] of weights) {
    if (weight === undefined) continue;
    const weighed: ReturnType<typeof admitHumanNumericRange> =
      admitHumanNumericRange(`${path}.props.mask.${field}`, weight, {
        kind: "range", minimum: 0, maximum: 1, unit: "",
      });
    if (!weighed.success) return weighed;
  }
  if (mask?.rotationRate !== undefined) {
    const rate: ReturnType<typeof admitHumanNumericRange> =
      admitHumanNumericRange(
        `${path}.props.mask.rotationRate`,
        mask.rotationRate,
        { kind: "range", minimum: 1, maximum: Number.MAX_VALUE, unit: "" },
      );
    if (!rate.success) return rate;
  }
  return { success: true, value: { start, land, mask } };
}
