import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieCompilerSelection,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IHumanSelection } from "../human-selection/IHumanSelection";
import type { ICallList } from "./ICallList";
import type { IClockFacts } from "./IClockFacts";
import type { IPerformanceTiming } from "./IPerformanceTiming";
import { readCalls } from "./readCalls";
import type { registerPhaseClock } from "./registerPhaseClock";
import { schedulePerformance } from "./schedulePerformance";

export function readTiming(
  context: Context,
  selection: IAutoMovieCompilerSelection<"performance">,
  clock: ReturnType<typeof registerPhaseClock>,
  facts?: IClockFacts,
  list?: ICallList,
): IAutoMovieResult<IPerformanceTiming, Registry.IRelative<string>, IPerformanceTiming | null> {
  if (!list) {
    const source = readCalls(context, selection);
    if (!source.success) return source;
    list = source.value;
  }
  const root = context.member("performance", selection.id, selection.scope)!;
  const members = root.child("performers")!;
  const calls = list.calls.map((call) => ({ ...call, facts,
    entry: () => {
      const source = members.child(call.index)!.child("source")!;
      return source.child("type")?.value === "spawn" ? source.child("frame")?.value : undefined;
    },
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
      return props = held;
    },
  });
}
