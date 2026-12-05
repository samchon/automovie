import type { IAutoMovieLoftChain, IAutoMovieLoftSectionConnect, IAutoMovieLoftSectionSource } from "@automovie/interface";
import { AutoMovieEngineLoftSectionConnect } from "../../../../geometry/AutoMovieEngineLoftSectionConnect";
import { AutoMovieEngineLoftSectionSource } from "../../../../geometry/AutoMovieEngineLoftSectionSource";
import { readLoftChainLayerBracket } from "../../loftChainSampling";

import type { Owner } from "../Owner";

/**
 * Select the admitted section owner of a station.
 *
 * Validates explicit ownership before choosing the span law. Returns `null`
 * without an owner.
 */
export function owner(chain: IAutoMovieLoftChain, station: number): Owner | null {
  const [lo, hi]: [number, number] = readLoftChainLayerBracket(chain, station);
  const source: IAutoMovieLoftSectionSource.ISource | null =
    AutoMovieEngineLoftSectionSource.validate(chain, lo, hi);
  const span: IAutoMovieLoftSectionConnect.ISpan | null =
    AutoMovieEngineLoftSectionConnect.active(chain, station);
  if (span !== null)
    return span.kind === "basis" ? null : { kind: "span", span };
  const layer: IAutoMovieLoftChain.ILayer | undefined = chain.layers.find(
    (value: IAutoMovieLoftChain.ILayer): boolean => value.y === station,
  );
  const endpoint: IAutoMovieLoftSectionSource.IEndpoint | null =
    layer === undefined
      ? null
      : AutoMovieEngineLoftSectionSource.endpoint(layer);
  if (endpoint !== null) return { kind: "family", field: endpoint.field };
  if (
    chain.layers[lo] !== layer &&
    chain.layers[hi] !== layer &&
    (AutoMovieEngineLoftSectionSource.endpoint(chain.layers[lo]!) !== null ||
      AutoMovieEngineLoftSectionSource.endpoint(chain.layers[hi]!) !== null)
  )
    throw new Error(
      "An explicit native boundary has no declared adjoining generating field.",
    );
  if (source !== null) return { kind: "source", data: source.data };
  return null;
}
