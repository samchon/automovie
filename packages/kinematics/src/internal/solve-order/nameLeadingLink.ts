import type { IAutoMovieResolvedFrame } from "@automovie/interface";

/**
 * Name the link that a frame is rigid in, so that two frames can be compared.
 *
 * All frames that stay in the world have one name. A frame that follows a loose part or
 * a rule between moving frames has none.
 */
export function nameLeadingLink(frame: IAutoMovieResolvedFrame): string | null {
  if (frame.type === "fixed")
    return frame.body < 0 ? "world" : `${frame.body}:${frame.link}`;
  return frame.type === "derived" && (frame.rule.type === "held" || frame.rule.type === "base")
    ? "world"
    : null;
}
