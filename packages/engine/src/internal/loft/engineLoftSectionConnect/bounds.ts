import type { IAutoMovieLoftSectionConnect } from "@automovie/interface";

/**
 * Station bounds of a section span.
 *
 * Throws for an unsupported span kind.
 */
export function bounds(
  span: IAutoMovieLoftSectionConnect.ISpan,
): readonly [number, number] {
  if (span?.kind === "native")
    return [span.law.ends[0].station, span.law.ends[1].station];
  if (span?.kind === "basis" || span?.kind === "mixed")
    return [span.from, span.to];
  throw new Error("The present native span kind is unsupported.");
}
