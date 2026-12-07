import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionConnect,
  IAutoMovieLoftSectionSource,
} from "@automovie/interface";

import { endpoint as readEndpoint } from "../engineLoftSectionSource/endpoint";
import { bounds } from "./bounds";

/**
 * Find the section span holding a station.
 *
 * Returns `null` without spans. Throws for a span with inverted bounds.
 */
export function active(
  chain: IAutoMovieLoftChain,
  station: number,
): IAutoMovieLoftSectionConnect.ISpan | null {
  if (chain.sectionSpans === undefined) return null;
  for (const span of chain.sectionSpans) {
    const [first, last]: readonly [number, number] = bounds(span);
    if (last <= first)
      throw new Error("A present native span has invalid physical bounds.");
    // A mixed law's opposite law is a view source, read at every station, or an endpoint bound to one of the chain's layers.
    if (span.kind === "mixed" && span.basis.kind === "endpoint") {
      const bound: IAutoMovieLoftSectionSource.IEndpoint = span.basis;
      if (bound.field.kind !== "basis")
        throw new Error(
          "The present mixed law has no complete basis endpoint.",
        );
      const layer: IAutoMovieLoftChain.ILayer | undefined = chain.layers.find(
        (entry: IAutoMovieLoftChain.ILayer): boolean =>
          entry.y === bound.binding.station,
      );
      if (layer !== undefined)
        readEndpoint({
          ...layer,
          sectionSource: bound,
        });
    }
    if (station >= first && station <= last) return span;
  }
  return null;
}
