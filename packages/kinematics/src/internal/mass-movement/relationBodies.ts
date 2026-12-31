import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/** Bodies on the current clock. A held or delayed child supplies its own placement. */
export function relationBodies(frame: IAutoMovieResolvedFrame): readonly number[] {
  if (frame.type !== "derived") return frame.body >= 0 ? [frame.body] : [];
  return frame.rule.type === "held" || frame.rule.type === "delayed"
    ? []
    : [...frame.of.flatMap(relationBodies), ...frame.bodies];
}
