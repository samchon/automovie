import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartOfferLimb,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { readPhaseInstant } from "../../phase-clock/readPhaseInstant";
import { prepareLimbOffer } from "./prepareLimbOffer";

/**
 * Let a limb stop where it first meets another performer within a window.
 *
 * @param context The performer.
 * @param phases The clock that names the window's instants.
 * @param props The limb and its window.
 * @param path The operand's address, for the findings.
 * @returns The part {@link prepareLimbOffer} prepares, or a finding for a
 *   window that does not open before it closes.
 */
export function prepareOfferLimb<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<Instant>,
  props: IAutoMovieMotionHumanPartOfferLimb<Instant>["props"],
  path: string,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const opening: ReturnType<typeof readPhaseInstant> = readPhaseInstant(
    context,
    phases,
    props.start,
    `${path}.props.start`,
  );
  if (!opening.success) return opening;
  const closing: ReturnType<typeof readPhaseInstant> = readPhaseInstant(
    context,
    phases,
    props.end,
    `${path}.props.end`,
  );
  if (!closing.success) return closing;
  const start: number = opening.value;
  const end: number = closing.value;
  if (!(start < end))
    return refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: `${path}.props.end`,
      value: props.end,
      feasible: {
        kind: "range",
        minimum: start,
        maximum: null,
        unit: "s",
        open: "minimum",
      },
      reason: `the limb's window closes at ${end.toFixed(3)} s, not after it opens at ${start.toFixed(3)} s`,
      fix: "name a closing instant after the opening one",
    }, context.offset + end);
  return {
    success: true,
    value: prepareLimbOffer(context, { limb: props.limb, start, end }),
  };
}
