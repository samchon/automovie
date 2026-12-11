import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanFlightTethered,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedPart,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import type { IElastic as IPrepareHumanFlightTetherElastic } from "./IElastic";
import type { ISpan as IPrepareHumanFlightTetherSpan } from "./ISpan";
import type { IState as IPrepareHumanFlightTetherState } from "./IState";
import type { ITether as IPrepareHumanFlightTetherTether } from "./ITether";
import { prepareFree as prepareHumanFlightTetherPrepareFree } from "./prepareFree";
import { prepareTether as prepareHumanFlightTetherPrepareTether } from "./prepareTether";
import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../../human-refusal-diagnostics/HumanMotionBound";

/** Prepare the theatrical cord's vertical root trajectory on the named clock. */
export function prepare<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanFlight.ITether<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const start: number = props.phases.time(props.start);
  const end: number = props.phases.time(props.end);
  HumanMotionBound.within(
    "start",
    start,
    0,
    props.phases.end,
    "s",
  );
  HumanMotionBound.within(
    "end",
    end,
    start,
    props.phases.end,
    "s",
    "minimum",
  );
  const prepared: IPrepareHumanFlightTetherTether = prepareHumanFlightTetherPrepareTether(
    context,
    props,
    start,
    props.velocity,
  );
  const { taut, lowest }: IAutoMovieMotionHumanFlightTethered = prepared.measure;
  const duration: number = end - start;
  const spans: IPrepareHumanFlightTetherSpan[] = [
    { start: 0, read: prepared.free },
  ];
  let cursor: number = taut;
  let elastic: IPrepareHumanFlightTetherElastic = prepared.first;
  let cycle: number | undefined;
  while (cursor < duration) {
    spans.push({ start: cursor, read: elastic.read });
    const release: number = elastic.release();
    if (cursor + release >= duration) break;
    const leaving: IPrepareHumanFlightTetherState = elastic.read(release);
    const detached: number = cursor + release;
    const free: (t: number) => IPrepareHumanFlightTetherState = prepareHumanFlightTetherPrepareFree(
      leaving,
    );
    spans.push({ start: detached, read: free });
    const next: number = prepared.recapture(leaving);
    const caught: number = detached + next;
    if (detached <= cursor || caught <= detached)
      throw createHumanMotionAbort({
        kind: "parameter", axis: "stiffness", value: props.stiffness,
        reason: "slack and taut cannot be ordered on the action clock",
        fix: "use a slower virtual cord response",
      });
    if (prepared.undamped) {
      cycle = caught - taut;
      break;
    }
    cursor = caught;
    if (cursor < duration) elastic = prepared.elastic(free(next));
  }
  const select: (t: number) => number = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    spans.length,
    (i: number): number => spans[i]!.start,
  );
  function read(t: number): IAutoMovieMotionHumanPosture {
    const seconds: number = t - start;
    const elapsed: number = cycle === undefined || seconds < taut
      ? seconds
      : taut + ((seconds - taut) % cycle);
    const span: IPrepareHumanFlightTetherSpan = spans[select(elapsed) - 1]!;
    return {
      ...prepared.entry,
      root: {
        ...prepared.entry.root,
        y: prepared.level - span.read(elapsed - span.start).extension,
      },
    };
  }
  return prepareHumanPart({
    tracks: [{
      type: "posture", name: `flightTether:${start}:${end}`, slot: 0,
      start, end, over: true, channels: ["root"], driven: ["root"], read,
    }],
    events: [
      { name: "taut", time: start + taut },
      { name: "lowest", time: start + lowest },
      { name: "rebound", time: start + lowest },
    ].filter((event): boolean => event.time <= end),
    ends: { kind: "airborne" },
    flights: 1,
  });
}
