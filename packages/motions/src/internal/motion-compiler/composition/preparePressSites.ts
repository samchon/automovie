import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartPressSites,
  IAutoMovieMotionHumanPhases,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { timePressSites } from "../timing/timePressSites";

/** Publish the press events of a row of contacts on the action's clock. */
export function preparePressSites(
  context: IAutoMovieMotionHumanActionContext,
  phases: IAutoMovieMotionHumanPhases<string>,
  props: IAutoMovieMotionHumanPartPressSites.IProps<string>,
  path: string,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const start: number = phases.time(props.start);
  const base: number = props.time === undefined ? start : phases.time(props.time);
  const contacts: readonly IAutoMovieMotionHumanPartPressSites.IContact<string>[] = props.contacts;
  if (contacts.length === 0)
    return refuseHumanMotion({
      kind: "parameter",
      axis: `${path}.props.contacts`,
      value: 0,
      reason: "a press row needs at least one contact",
      fix: "declare one or more pressed sites",
    }, context.offset);
  const explicit: boolean = contacts.some((contact) => contact.time !== undefined);
  const events: IAutoMovieMotionEvent[] = [];
  if (explicit) {
    let previous: number = base;
    for (const [i, contact] of contacts.entries()) {
      const at: number = contact.time === undefined
        ? previous
        : typeof contact.time === "number"
          ? base + contact.time
          : phases.time(contact.time);
      events.push({ name: `press${i + 1}`, time: at });
      previous = at;
    }
  } else {
    const timed: ReturnType<typeof timePressSites> = timePressSites(
      context,
      `${path}.props`,
      props,
    );
    if (!timed.success) {
      return {
        success: false,
        value: null,
        errors: timed.errors,
        ...(timed.warnings === undefined ? {} : { warnings: timed.warnings }),
      };
    }
    for (const [i, time] of timed.value.times.entries())
      events.push({ name: `press${i + 1}`, time: start + time });
  }
  return { success: true, value: prepareHumanPart({ events }) };
}
