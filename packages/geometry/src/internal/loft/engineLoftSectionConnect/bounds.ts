import type { IAutoMovieLoftSectionConnect } from "../../../geometry/loft/IAutoMovieLoftSectionConnect";


/** Station bounds of a section span. */
export function bounds(
  span: IAutoMovieLoftSectionConnect.ISpan,
): readonly [number, number] {
  return span.kind === "native"
    ? [span.law.ends[0].station, span.law.ends[1].station]
    : [span.from, span.to];
}
