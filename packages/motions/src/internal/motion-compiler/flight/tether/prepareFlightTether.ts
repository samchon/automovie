import { AutoMovieCoreKeyframeSearch } from "@automovie/core";
import type {
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFlightTethered,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareHumanPart } from "../../../action-preparation/prepareHumanPart";
import { admitHumanNumericRange } from "../../../human-refusal-diagnostics/admitHumanNumericRange";
import { refuseHumanMotion } from "../../../human-refusal-diagnostics/refuseHumanMotion";
import { withContactWarnings } from "../../../partner-contact/withContactWarnings";
import type { IFlightTether } from "./IFlightTether";
import type { IFlightTetherElastic } from "./IFlightTetherElastic";
import type { IFlightTetherSpan } from "./IFlightTetherSpan";
import type { IFlightTetherState } from "./IFlightTetherState";
import { prepareFlightTetherFree } from "./prepareFlightTetherFree";
import { prepareFlightTetherLaw } from "./prepareFlightTetherLaw";

/**
 * A fall on an elastic cord on the named clock
 * (`AutoMovieMotionHumanFlight.tether`): the root's vertical course through
 * `prepareFlightTetherLaw`'s slack and elastic spans, chained at each tension
 * switch and repeated by its period once an undamped cord recaptures. The part
 * publishes `taut`, `lowest` and `rebound` and ends airborne.
 */
export function prepareFlightTether<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.ITether<Instant>,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, IAutoMovieMotionHumanPreparedPart | null> {
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  const begins = admitHumanNumericRange("start", start, {
    kind: "range",
    minimum: 0,
    maximum: props.phases.end,
    unit: "s",
  });
  if (!begins.success) return begins;
  const ends = admitHumanNumericRange("end", end, {
    kind: "range",
    minimum: start,
    maximum: props.phases.end,
    open: "minimum",
    unit: "s",
  });
  if (!ends.success) return ends;
  const tether = prepareFlightTetherLaw(
    context,
    props,
    start,
    props.velocity,
  );
  if (!tether.success && tether.value === null)
    return { ...tether, value: null };
  const prepared: IFlightTether = tether.value!;
  const { taut, lowest }: IAutoMovieMotionHumanFlightTethered = prepared.measure;
  let duration: number = Math.min(end - start, prepared.limit ?? Infinity);
  let refused: IAutoMovieResult.IFailure<unknown, IAutoMovieMotionError> | undefined = tether.success
    ? undefined
    : tether;
  const spans: IFlightTetherSpan[] = [
    { start: 0, read: prepared.free },
  ];
  let cursor: number = taut;
  let elastic: IFlightTetherElastic = prepared.first;
  let cycle: number | undefined;
  while (cursor < duration) {
    spans.push({ start: cursor, read: elastic.read });
    const release: number = elastic.release();
    if (cursor + release >= duration) break;
    const leaving: IFlightTetherState = elastic.read(release);
    const detached: number = cursor + release;
    const free: (t: number) => IFlightTetherState = prepareFlightTetherFree(leaving);
    const next: number = prepared.recapture(leaving);
    const caught: number = detached + next;
    if (detached <= cursor || caught <= detached) {
      refused ??= withContactWarnings(refuseHumanMotion({
        kind: "parameter", axis: "stiffness", value: props.stiffness,
        reason: "slack and taut cannot be ordered on the action clock",
        fix: "use a slower virtual cord response",
      }, context.offset + start + detached, { ...prepared.entry.root, y: prepared.level - leaving.extension }), tether);
      duration = detached;
      break;
    }
    spans.push({ start: detached, read: free });
    if (prepared.undamped) {
      cycle = caught - taut;
      break;
    }
    cursor = caught;
    if (cursor < duration) elastic = prepared.elastic(free(next));
  }
  const select: (t: number) => number = AutoMovieCoreKeyframeSearch.prepareFirstAfter(
    spans.length,
    (i: number): number => spans[i]!.start,
  );
  function read(t: number): IAutoMovieMotionHumanPosture {
    const seconds: number = t - start;
    const elapsed: number = cycle === undefined || seconds < taut
      ? seconds
      : taut + ((seconds - taut) % cycle);
    const span: IFlightTetherSpan = spans[select(elapsed) - 1]!;
    return {
      ...prepared.entry,
      root: {
        ...prepared.entry.root,
        y: prepared.level - span.read(elapsed - span.start).extension,
      },
    };
  }
  const through = start + duration;
  if (refused !== undefined && through <= start)
    return { ...refused, value: null };
  const value = prepareHumanPart({
    tracks: [{
      type: "posture", name: `flightTether:${start}:${end}`, slot: 0,
      start, end: through, over: true, channels: ["root"], driven: ["root"], read,
    }],
    events: [
      { name: "taut", time: start + taut },
      { name: "lowest", time: start + lowest },
      { name: "rebound", time: start + lowest },
    ].filter((event): boolean => event.time <= through),
    ...(refused === undefined ? { ends: { kind: "airborne" as const } } : {}),
    flights: 1,
  });
  return refused === undefined
    ? withContactWarnings({ success: true, value }, tether)
    : { ...refused, value };
}
