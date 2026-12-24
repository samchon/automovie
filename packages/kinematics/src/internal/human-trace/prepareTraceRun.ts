import type {
  IAutoMovieCompilerFinding as Finding,
  IAutoMovieResult as Result,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import type { IGoalContext } from "../human-goals/IGoalContext";
import type { IGoalTrack } from "../human-goals/IGoalTrack";
import type { IPreparedTrace } from "./IPreparedTrace";
import type { TraceEntry } from "./TraceEntry";
import { prepareTracePath } from "./prepareTracePath";
import { prepareTraceTrack } from "./prepareTraceTrack";

/**
 * Prepare adjacent strokes of one rigid tool on stationary surfaces. Only
 * the incoming wrist depends on an earlier stroke. Moving carriers, gaps
 * and changes of grip need the full reader at each transition.
 */
export function prepareTraceRun(
  actions: readonly IHumanAction[],
  context: IGoalContext,
  bind: (span: IGoalTrack) => TraceEntry | undefined,
  entered: TraceEntry = context.base,
): Result<IPreparedTrace, Finding, null> | undefined {
  if (actions.length < 2) return undefined;
  const performer = actions[0]!.row.performer;
  if (!context.actors.has(performer)) return undefined;
  const parts: Extract<IHumanAction.Part, { type: "traceAlong" }>[] = [];
  let prop: string | undefined;
  let start: number | undefined;
  let end: number | undefined;
  for (const action of actions) {
    const { row } = action;
    const strokes = action.parts.filter((part) => part.type === "traceAlong");
    if (row.performer !== performer || strokes.length !== 1) return undefined;
    const part = strokes[0]!;
    const { frame, effector, elbow } = part.props;
    if (
      elbow ||
      effector.type !== "held" ||
      (prop !== undefined &&
      effector.prop !== prop)
    )
      return undefined;
    if (frame.type !== "world" && !(frame.type === "site" && frame.entity !== undefined &&
        !context.actors.has(frame.entity) && context.declarations.get(frame.entity)?.fixed &&
        !context.props.drives?.has(frame.entity))) return undefined;
    const from = row.instants.find(
      (item) => item.name === part.props.start,
    )?.filmSecond;
    const to = row.instants.find(
      (item) => item.name === part.props.end,
    )?.filmSecond;
    if (from === undefined || to === undefined || !(from < to &&
      to <= row.interval.end) ||
        (end !== undefined && from !== end)) return undefined;
    prop = effector.prop;
    start ??= from;
    end = to;
    parts.push(part);
  }
  if (start === undefined || end === undefined || !context.custody?.some((
    hold,
  ) =>
    hold.prop === prop && hold.carrier === performer && !hold.moving &&
    hold.interval.start <= start && hold.interval.end >= end)) return undefined;

  const arms: IGoalTrack[] = [];
  let entry = entered;
  for (const [index, part] of parts.entries()) {
    const { row } = actions[index]!;
    context.visit?.(row);
    const path = prepareTracePath(row, part.props);
    if (!path.success) return path;
    const track = prepareTraceTrack(
      context,
      row,
      part.props,
      path.value,
      entry,
    );
    if (!track.success) return track;
    arms.push(track.value);
    if (index !== 0) continue;
    // This temporary span is queried only at the next opening's left limit.
    // The published tracks keep their individual clocks and never read it.
    const base = bind({
      ...track.value,
      end,
      at: (instant, actor) => arms[arms.length - 1]!.at(instant, actor),
    });
    // Let the sequential binder locate conflicts at the precise stroke.
    if (!base) return undefined;
    entry = base;
  }
  return {
    success: true,
    value: { arms, contacts: [], consumed: new Set(parts) },
  };
}
