import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedLoose,
  IAutoMovieStagedMotion,
  IAutoMovieStagingDemand,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import { locateFindings } from "../finding-placing/locateFindings";
import { projectionWarning } from "../least-work/projectionWarning";
import { unitAttitude } from "../least-work/unitAttitude";
import type { IMovement } from "../leg-solving/IMovement";
import type { ITimed } from "../leg-solving/ITimed";
import type { ILooseRun } from "../loose-running/ILooseRun";
import { stiffLoose } from "../loose-running/stiffLoose";
import { impactsOfRuns } from "../strike-resolving/impactsOfRuns";
import { cutPieces } from "./cutPieces";
import { listLeftStarts } from "./listLeftStarts";
import { trimPrefixForPoint } from "./trimPrefixForPoint";

/**
 * Write a movement as the motion that is played.
 *
 * A loose part has the states of its runs. One that nobody has run keeps its rest shape on its body. A closed
 * loop of joints is open from the second of its run on, or from the begin of its body where it was open there.
 *
 * The motion that is given out has a name, and is written and tested once. Every other one is a draft,
 * which is read once more while the staging is solved.
 *
 * @param impacts Read declared impacts only when writing a motion. Tracking loose sites during
 *   an impact calculation reads the same pieces without starting another impact calculation.
 * @param movement The movement, in which the roots and joints that moved by themselves are laid already.
 * @param props.name The name of the motion that is given out, or `null` for a draft.
 * @param props.loose What moved by itself, in order of time.
 * @param props.end Second at which it ends. Absent, the end of the staging.
 */
export function assembleMovement(
  timed: ITimed,
  { pieces }: Pick<IMovement, "pieces">,
  props: {
    readonly name: string | null;
    readonly loose: readonly Pick<ILooseRun, "loose" | "events" | "opened">[];
    /** Draft-only link identities keyed by the event body array retained through sorting. */
    readonly impactLinks?: Map<Int32Array, readonly [number | null, number | null]>;
    readonly end?: number;
    readonly point?: IAutoMovieStagingDemand.IPoint;
    readonly ties?: AutoMovieKinematicsMotionWriting.IProps["ties"];
  },
  impacts?: (
    timed: ITimed,
    pieces: readonly IAutoMovieResolvedPieces[],
    end: number,
  ) => AutoMovieKinematicsMotionWriting.IProps["events"],
): IAutoMovieStagingResult<IAutoMovieStagedMotion, IAutoMovieStagedMotion | null> {
  const { name } = props;
  const { passes, staging, schedule } = timed;
  const stored: Map<number, IAutoMovieStagedLoose[]> = new Map();
  for (const run of props.loose)
    for (const { body, parts } of run.loose) {
      const known = stored.get(body);
      if (!known) stored.set(body, [...parts]);
      else for (const part of parts) known.push(part);
    }
  for (const { body, parts } of stiffLoose(staging, schedule)) {
    const known = stored.get(body);
    if (!known) stored.set(body, [...parts]);
    else {
      const present = new Set(known.map(({ part }) => part));
      for (const part of parts) if (!present.has(part.part)) known.push(part);
    }
  }
  const loose: readonly AutoMovieKinematicsMotionWriting.ILoose[] = [...stored]
    .sort(([a], [b]) => a - b)
    .map(([body, parts]) => ({ body, parts: parts.sort((a, b) => a.part - b.part || a.interval.start - b.interval.start) }));
  const opened: readonly AutoMovieKinematicsMotionWriting.IOpened[] = [
    ...staging.bodies.flatMap(({ from, start }, body) =>
      (start?.loose?.opened ?? []).map((coupling) => ({
        body,
        coupling,
        second: schedule.seconds[from]!,
      }))),
    ...props.loose.flatMap((run) => run.opened ?? []),
  ];
  // An impact inserts a knot inside the original cubic. Only the original
  // ends have to be unit quaternions. Projecting the two new ends separately
  // would change the orientation and angular velocity away from the cut.
  const whole = pieces.map((entry, index) => {
    if (entry.attitude === null) return entry;
    const { angle } = staging.staging.tolerance;
    const attitude = unitAttitude(entry.attitude, angle, (start, end) => {
      passes.tell(projectionWarning("AutoMovieKinematicsMotionWriting.write", index, angle, start, end));
    });
    return attitude === entry.attitude ? entry : { ...entry, attitude };
  });
  const events = [
    ...impactsOfRuns(staging, props.loose, props.impactLinks),
    ...(impacts?.(timed, whole, props.end ?? Infinity) ?? []),
  ];
  const cut = cutAtImpacts(whole, events);
  const starts: ReturnType<typeof listLeftStarts> = listLeftStarts(timed, cut);
  if (!starts.success) return { ...starts, value: null };
  const defaultEnd: number = schedule.seconds[1]!;
  const trimmed =
    props.point === undefined
      ? null
      : trimPrefixForPoint(
          timed,
          cut,
          loose,
          events,
          opened,
          starts.value,
          props.ties,
          props.point,
          props.end ?? defaultEnd,
        );
  const finalStarts = trimmed?.starts ?? starts.value;
  const written: AutoMovieKinematicsMotionWriting.IProps = {
    staging,
    schedule: trimmed?.schedule ?? schedule,
    pieces: trimmed?.pieces ?? cut,
    ...(props.ties && { ties: props.ties }),
    loose,
    events: trimmed?.events ?? events,
    ...(opened.length === 0 ? {} : { opened }),
    ...(finalStarts.length === 0 ? {} : { starts: finalStarts }),
    ...(props.end === undefined ? {} : { end: props.end }),
  };
  return locateFindings(
    staging,
    staging.statements,
    name === null
      ? AutoMovieKinematicsMotionWriting.draft(written)
      : passes.writeMotion(name, written),
  );
}

/**
 * Split any movement piece that strictly spans an impact of its body so every moving curve carries
 * an explicit knot at the impact second without altering any polynomial value or rate.
 */
function cutAtImpacts(
  pieces: readonly IAutoMovieResolvedPieces[],
  events: readonly AutoMovieKinematicsMotionWriting.IProps["events"][number][],
): readonly IAutoMovieResolvedPieces[] {
  const byBody: Map<number, number[]> = new Map();
  for (const event of events) {
    if (event.kind !== "impact") continue;
    for (const body of event.bodies) {
      let list: number[] | undefined = byBody.get(body);
      if (list === undefined) {
        list = [];
        byBody.set(body, list);
      }
      list.push(event.second);
    }
  }
  if (byBody.size === 0) return pieces;
  const cutsByBody: Map<number, readonly number[]> = new Map();
  for (const [body, list] of byBody)
    cutsByBody.set(
      body,
      [...new Set(list)].sort((a, b) => a - b),
    );
  let changed: boolean = false;
  const split: IAutoMovieResolvedPieces[] = [];
  for (const entry of pieces) {
    const cuts: readonly number[] | undefined = cutsByBody.get(entry.body);
    if (cuts === undefined) {
      split.push(entry);
      continue;
    }
    const { start, end } = entry.interval;
    const inside: number[] = [];
    for (const second of cuts)
      if (second > start && second < end) inside.push(second);
    if (inside.length === 0) {
      split.push(entry);
      continue;
    }
    changed = true;
    let from: number = start;
    for (const second of inside) {
      split.push(cutPieces(entry, { start: from, end: second }));
      from = second;
    }
    split.push(cutPieces(entry, { start: from, end }));
  }
  return changed ? split : pieces;
}
