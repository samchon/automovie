import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieCompilerSelection,
  IAutoMovieResult,
} from "@automovie/interface";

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
  const members = context.member("performance", selection.id, selection.scope)!.child("performers")!;
  const calls = list.calls.map((call) => ({ ...call, facts,
    entry: () => {
      const source = members.child(call.index)!.child("source")!;
      return source.child("type")?.value === "spawn" ? source.child("frame")?.value : undefined;
    },
  }));
  return schedulePerformance(context, clock, list.performers, calls, list.cues);
}
