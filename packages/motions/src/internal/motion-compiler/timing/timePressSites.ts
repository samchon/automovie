import type {
  IAutoMovieMotionError,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPartPressSites,
  IAutoMovieMotionHumanVariation,
  IAutoMovieResult,
} from "@automovie/interface";

import { INTERVAL } from "../../device-touch/type-text-timing/INTERVAL";
import { LEAD } from "../../device-touch/type-text-timing/LEAD";
import { defaultsNumber } from "../../defaults/defaultsNumber";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { AutoMovieMotionHumanVariation as Variation } from "../../../primitives/human/authoring/variation/AutoMovieMotionHumanVariation";
import { prepareJitter } from "../../striking-timing/human-skill/prepareJitter";
import type { IHumanOperationTiming } from "./IHumanOperationTiming";

/** The press instants an operation declares, relative to its own start. */
export interface IPressSitesSchedule {
  /** The whole row's seconds. */
  seconds: number;

  /** Seconds of each contact from the row's start. */
  times: readonly number[];

  /** The variation uses the pacing read. */
  uses: readonly IAutoMovieMotionHumanVariation.IUse[];
}

/**
 * Pace an operation's press contacts without an action clock.
 *
 * A row whose contacts carry no seconds starts after a brief lead and spaces
 * each contact by the performer's typing interval, plus an authored wait after
 * a contact. Explicit seconds are read as stated, relative to the row's time.
 */
export function timePressSites(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  props: IAutoMovieMotionHumanPartPressSites.IProps<string>,
): IAutoMovieResult<IPressSitesSchedule, IAutoMovieMotionError, null> {
  const contacts: readonly IAutoMovieMotionHumanPartPressSites.IContact<string>[] = props.contacts;
  if (contacts.length === 0)
    return refuseHumanMotion({
      kind: "parameter",
      performer: context.subject,
      axis: `${axis}.contacts`,
      value: 0,
      reason: "a press row needs at least one contact",
      fix: "declare one or more pressed sites",
    }, context.offset);
  const waits: IAutoMovieMotionError[] = [];
  for (const [i, contact] of contacts.entries()) {
    if (contact.after === undefined) continue;
    const admitted = admitHumanNumericRange(
      `${axis}.contacts[${i}].after`,
      contact.after,
      { kind: "range", minimum: 0, maximum: null, unit: "s" },
    );
    if (!admitted.success) waits.push(...admitted.errors);
  }
  if (waits.length !== 0)
    return { success: false, value: null, errors: waits };
  const explicit: boolean = contacts.some((contact) => contact.time !== undefined);
  const hold: number = defaultsNumber(context, { key: "press.hold" }).value;
  const uses: IAutoMovieMotionHumanVariation.IUse[] = [];
  const times: number[] = [];
  let seconds: number;
  if (explicit) {
    let clock: number = 0;
    for (const [i, contact] of contacts.entries()) {
      const value: number = contact.time === undefined
        ? clock
        : numericTime(contact.time);
      if (!Number.isFinite(value) || value < 0)
        return refuseHumanMotion({
          kind: "parameter",
          performer: context.subject,
          axis: `${axis}.contacts[${i}].time`,
          value: contact.time,
          reason: "a press needs a finite nonnegative second",
          fix: "give the contact a second from the row's time",
        }, context.offset);
      times.push(value);
      clock = Math.max(clock, value);
      const held: number = contact.hold === undefined
        ? hold
        : typeof contact.hold === "number"
          ? contact.hold
          : hold;
      clock = Math.max(clock, value + held);
      if (contact.rest !== undefined && typeof contact.rest === "number")
        clock = Math.max(clock, contact.rest);
      if (contact.after !== undefined && contact.after > 0)
        clock += contact.after;
    }
    seconds = clock;
  } else {
    const qualified: ReturnType<typeof Variation.quantity> = Variation.quantity(
      context,
      { range: INTERVAL },
    );
    const interval: number = qualified.value;
    uses.push(qualified.use);
    const jitter = prepareJitter(context.skill);
    let time: number = LEAD;
    for (const [i, contact] of contacts.entries()) {
      times.push(time);
      const span: number = jitter(context.random(`key${i}`), interval);
      time += span + (contact.after ?? 0);
    }
    seconds = time;
  }
  return { success: true, value: { seconds, times, uses } };
}

/** Read a contact's numeric second, refusing an instant before a clock exists. */
export function numericTime(value: string | number): number {
  if (typeof value === "number") return value;
  if (value === "start") return 0;
  return Number.NaN;
}

/** Time an operation by its press contacts. */
export function timeHumanPressSites(
  context: IAutoMovieMotionHumanActionContext,
  axis: string,
  props: IAutoMovieMotionHumanPartPressSites.IProps<string>,
): IAutoMovieResult<IHumanOperationTiming, IAutoMovieMotionError, null> {
  const scheduled: ReturnType<typeof timePressSites> = timePressSites(
    context,
    axis,
    props,
  );
  if (!scheduled.success) return scheduled;
  const events: IAutoMovieMotionEvent[] = scheduled.value.times.map(
    (time: number, i: number): IAutoMovieMotionEvent => ({
      name: `press${i + 1}`,
      time,
    }),
  );
  return {
    success: true,
    value: {
      seconds: scheduled.value.seconds,
      events,
      uses: scheduled.value.uses,
    },
  };
}
