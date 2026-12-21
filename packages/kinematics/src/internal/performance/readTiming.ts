import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieCompilerSelection,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanSelection } from "../human-selection/IHumanSelection";
import type { ICallList } from "./ICallList";
import type { IClockFacts } from "./IClockFacts";
import type { IPerformanceCall } from "./IPerformanceCall";
import type { IPerformanceTiming } from "./IPerformanceTiming";
import { prepareBarRig } from "./prepareBarRig";
import { readCalls } from "./readCalls";
import type { registerPhaseClock } from "./registerPhaseClock";
import { schedulePerformance } from "./schedulePerformance";

export function readTiming(
  context: Context,
  selection: IAutoMovieCompilerSelection<"performance">,
  clock: ReturnType<typeof registerPhaseClock>,
  facts?: IClockFacts,
  list?: ICallList,
  diagnose = false,
): IAutoMovieResult<IPerformanceTiming, Registry.IRelative<string>, IPerformanceTiming | null> {
  if (!list) {
    const source = readCalls(context, selection);
    if (!source.success) return source;
    list = source.value;
  }
  const root = context.member("performance", selection.id, selection.scope)!;
  const members = root.child("performers")!;
  const bars = new Map(facts?.bars?.map((data) => [data.actor, data]));
  const entries = new Map<string, ReturnType<NonNullable<IPerformanceCall["bar"]>>>();
  const performerIndex = new Map(list.performers.map((id, index) => [id, index]));
  function performerBar(actor: string): ReturnType<NonNullable<IPerformanceCall["bar"]>> {
    const data = bars.get(actor);
    if (!data) return undefined;
    if (entries.has(actor)) return entries.get(actor);
    const index = performerIndex.get(actor);
    if (index === undefined) return undefined;
    const pose = members.child(index)!.child("pose")?.value;
    if (pose && ("type" in pose || pose.root)) return undefined;
    const rig = prepareBarRig(data);
    const joints = pose?.joints ?? [];
    let bones: IAutoMovieResolvedBones | undefined;
    const entry = {
      rig, joints,
      get bones() {
        bones ??= rig.resolve!({ skeleton: data.skeleton.id, root: null, joints: [...joints] });
        return bones;
      },
    };
    entries.set(actor, entry);
    return entry;
  }
  function performerEntry(actor: string) {
    const index = performerIndex.get(actor);
    if (index === undefined) return undefined;
    const source = members.child(index)!.child("source")!;
    return source.child("type")?.value === "spawn" ? source.child("frame")?.value : undefined;
  }
  const calls = list.calls.map((call) => ({ ...call, facts,
    bar: () => performerBar(call.performer),
    performerBar,
    entry: () => performerEntry(call.performer),
    performerEntry,
  }));
  // The schedule only depends on the selected person's profile or seed.
  // Read the initial grips lazily, without projecting prop models or tracks.
  let props: IHumanSelection["props"] | undefined;
  return schedulePerformance(context, clock, list.performers, calls, list.cues, {
    performers: list.performers.map((id, index) => ({
      id,
      get profile() { return members.child(index)!.child("profile")?.value; },
      get seed() { return members.child(index)!.child("seed")?.value; },
    })),
    get props() {
      if (props) return props;
      const rows = root.child("props");
      const held: IHumanSelection["props"][number][] = [];
      for (let i = 0; rows; i++) {
        const row = rows.child(i);
        if (!row) break;
        held.push({ id: row.child("id")!.value, held: row.child("held")?.value });
      }
      props = held;
      return props;
    },
  }, diagnose);
}
