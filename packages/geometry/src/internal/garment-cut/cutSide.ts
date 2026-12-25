import type { IAutoMovieGarmentSpan } from "@automovie/interface";

import type { ICutRun } from "./ICutRun";
import type { ICutSide } from "./ICutSide";

export function cutSide(
  spans: readonly IAutoMovieGarmentSpan[],
  runs: ReadonlyMap<string, Map<string, ICutRun>>,
): ICutSide {
  const parts: ICutSide["spans"] = [];
  const breaks: number[] = [];
  const marks: Map<string, number> = new Map();
  let length: number = 0;
  for (const span of spans) {
    const run: ICutRun | undefined = runs.get(span.panel)?.get(span.edge);
    if (!run)
      throw new RangeError(`Unknown seam span ${span.panel}.${span.edge}`);
    const { from, to } = span;
    const low: number = Math.min(from, to);
    const high: number = Math.max(from, to);
    if (low < 0 || low >= high || high > 1 || run.edge.opening !== undefined)
      throw new RangeError(`Invalid sewing interval on ${span.edge}`);
    run.covered.push([low, high]);
    const start: number = length;
    length += (high - low) * run.length;
    parts.push({ run, start, end: length, from, to });
    for (const t of run.stations.keys())
      if (t >= low && t <= high)
        breaks.push(start + Math.abs(t - from) * run.length);
    for (const notch of run.notches) {
      if (notch.at < low || notch.at > high) continue;
      const distance: number = start + Math.abs(notch.at - from) * run.length;
      if (marks.has(notch.id) && marks.get(notch.id) !== distance)
        throw new RangeError(`Repeated mark ${notch.id}`);
      marks.set(notch.id, distance);
    }
    breaks.push(start, length);
  }
  if (length <= 0) throw new RangeError("Empty seam");
  return { length, spans: parts, breaks, marks };
}
