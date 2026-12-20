import type {
  IAutoMovieCompilerQueryContext as Context,
  IAutoMovieCompilerRegistry as Registry,
  IAutoMovieCompilerSelection,
  IAutoMovieMotionPerformance as Performance,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IPerformanceSnapshot } from "./IPerformanceSnapshot";
import type { registerPhaseClock } from "./registerPhaseClock";
import { readTiming } from "./readTiming";

export function prepareSnapshot(
  context: Context,
  selection: IAutoMovieCompilerSelection<"performance">,
  clock: ReturnType<typeof registerPhaseClock>,
  demand: Reader.IRequest,
): IAutoMovieResult<IPerformanceSnapshot, Registry.IRelative<string>, null> {
  const timing: ReturnType<typeof readTiming> = readTiming(context, selection, clock);
  if (!timing.success) return { ...timing, value: null };
  const root: Context.IMember<Performance> = context.member("performance", selection.id, selection.scope)!;
  const rows: Context.IProjection<Performance["performers"]> = root.child("performers")!;
  const performers: IPerformanceSnapshot["performers"][number][] = [];
  const ids: readonly string[] = demand.performers ?? timing.value.performers;
  for (const id of ids) {
    const row: Context.IProjection<Performance.IPerformer> | undefined = rows.named(id);
    if (!row || performers.some((item) => item.id === id))
      return motionFailure("motion.prepare", "reference", id, "one performer per requested id",
        "A requested performer is absent or duplicated.");
    performers.push({
      id, source: row.child("source")!.value, pose: row.child("pose")?.value,
      skins: demand.display?.includes(id) ? row.child("skins")?.value : undefined,
    });
  }
  for (const id of [...(demand.display ?? []), ...(demand.shapes ?? []), ...(demand.keypoints ?? []),
    ...(demand.frames ?? []).map((frame) => frame.performer)])
    if (!ids.includes(id)) return motionFailure("motion.prepare", "reference", id,
      "a selected performer", "The requested projection belongs to another performer.");
  const props = root.field("props")?.value ?? [];
  const names: Set<string> = new Set(timing.value.performers);
  for (const [index, prop] of props.entries()) {
    if (names.has(prop.id)) return motionFailure("motion.prepare", "duplicate", prop.id,
      "a unique prop name", "A prop or performer already has this name.", ["props", index, "id"]);
    names.add(prop.id);
  }
  return { success: true, value: {
    selection, timing: timing.value, performers,
    environment: performers.some((row) => row.source.type === "placement") ? root.field("environment")?.value : undefined,
    simulations: root.field("simulations")?.value ?? [],
    props,
    forces: root.field("forces")?.value ?? [],
  } };
}
