import type { ILayerSpan } from "./ILayerSpan";
import type { ISpan } from "./ISpan";

/** Where the sequence declares the entry or the clip of a span. */
export function spanSegments(
  span: ISpan & Partial<Pick<ILayerSpan, "segments">>,
): readonly (string | number)[] {
  return span.segments ?? ["entries", span.index];
}
