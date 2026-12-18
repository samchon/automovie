import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IPreparedFallAt } from "../../flight/IPreparedFallAt";
import { prepareFallAt } from "../../flight/prepareFallAt";
import { noHumanMotionValue } from "../../human-refusal-diagnostics/noHumanMotionValue";
import { readHumanValidation } from "../../human-refusal-diagnostics/readHumanValidation";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareHumanFallPart } from "../../prepared-tracks/prepareHumanFallPart";

/**
 * Fall from `start` until the feet touch at `end`, slowed by the air and a
 * canopy that opens at `open`.
 *
 * The root follows the fall's path from the posture beneath it at `start`
 * (`human-reaction/fall/prepare-human-fall/prepare`: NASA Glenn's quadratic
 * drag in closed form when the fall is vertical, integrated otherwise; the
 * canopy's fill after Schulte and Moore, NASA CPAS 2011, eq. 2). The fall ends
 * where the lowest sole point of that posture meets the landing, and `end`
 * must be the second it does: {@link measureFlightFall} times it. The part
 * publishes `opened`, `inflated` and `touchdown`.
 *
 * @param path The operation's axis in the authoring tree, for refusals.
 */
export function prepareFlightFall<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  props: IAutoMovieMotionHumanFlight.IFall<Instant>,
  path: string,
): IAutoMovieResult<
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanPreparedPart | null
> {
  if (props.line !== undefined)
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.line`,
      value: undefined,
      reason: "the compiler has no service for a fall a line stops yet",
      fix: "fall without a line",
    }, context.offset);
  const window: ReturnType<typeof readHumanValidation<readonly [number, number]>> =
    readHumanValidation(
      context,
      (): readonly [number, number] => [
        phases.time(props.start),
        phases.time(props.end),
      ],
    );
  if (!window.success) return window;
  const [start, end] = window.value;
  if (!(end > start))
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.end`,
      value: end,
      feasible: { kind: "range", minimum: start, maximum: null, open: "minimum", unit: "s" },
      reason: `the fall ends at ${end} s, not after it starts at ${start} s`,
      fix: "end the fall after it starts",
    }, context.offset + start);
  const fall: ReturnType<typeof prepareFallAt> = prepareFallAt(context, props, start);
  if (fall.value === null) return noHumanMotionValue(fall);
  const { entry, path: descent }: IPreparedFallAt = fall.value;
  const placed: ReturnType<typeof prepareHumanFallPart<Instant>> =
    prepareHumanFallPart(
      context,
      {
        phases,
        ...(props.open === undefined ? {} : { open: props.open }),
        ...(props.keys === undefined ? {} : { keys: props.keys }),
      },
      { start, end },
      entry,
      descent,
    );
  return fall.success
    ? withContactWarnings(placed, window, fall)
    : {
        ...placed,
        success: false,
        errors: [...fall.errors, ...(placed.success ? [] : placed.errors)],
        ...withWarnings(),
      };

  function withWarnings(): { warnings?: IAutoMovieMotionError[] } {
    const warnings: IAutoMovieMotionError[] = [
      ...(window.warnings ?? []),
      ...(fall.warnings ?? []),
      ...(placed.warnings ?? []),
    ];
    return warnings.length === 0 ? {} : { warnings };
  }
}
