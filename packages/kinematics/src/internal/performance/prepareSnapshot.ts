import type {
  IAutoMovieCompilerOwner,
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
  function subjectAt(subject: NonNullable<IPerformanceSnapshot["props"][number]["subject"]>,
    type: "prop" | "performer", id: string): typeof subject {
    if (subject.type !== "reference" || subject.scope !== undefined) return subject;
    const path: IAutoMovieCompilerOwner[] = [...(selection.scope ?? []),
      { type: "performance", id: selection.id }, { type, id }];
    while (path.length && !context.member(subject.target, subject.id, path)) path.pop();
    return { ...subject, scope: path };
  }
  const ids: readonly string[] = demand.performers ?? timing.value.performers;
  for (const id of new Set(ids)) {
    const row: Context.IProjection<Performance.IPerformer> | undefined = rows.named(id);
    if (!row) return motionFailure("motion.prepare", "reference", id, "a declared performer",
      "A requested performer is absent.");
    const source = row.child("source")!.value;
    performers.push({
      id, source: source.type === "spawn" ? { ...source, subject: subjectAt(source.subject, "performer", id) } : source,
      pose: row.child("pose")?.value,
      skins: demand.display?.includes(id) ? row.child("skins")?.value : undefined,
    });
  }
  for (const id of [...(demand.display ?? []), ...(demand.shapes ?? []), ...(demand.keypoints ?? []),
    ...(demand.frames ?? []).map((frame) => frame.performer)])
    if (!ids.includes(id)) return motionFailure("motion.prepare", "reference", id,
      "a selected performer", "The requested projection belongs to another performer.");
  const props = (root.field("props")?.value ?? []).map((prop) => prop.subject
    ? { ...prop, subject: subjectAt(prop.subject, "prop", prop.id) } : prop);
  return { success: true, value: {
    selection, timing: timing.value, performers,
    environment: performers.some((row) => row.source.type === "placement") ? root.field("environment")?.value : undefined,
    simulations: root.field("simulations")?.value ?? [],
    props,
    forces: root.field("forces")?.value ?? [],
  } };
}
