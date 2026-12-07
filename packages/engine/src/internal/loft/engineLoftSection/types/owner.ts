import type {
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionConnect,
  IAutoMovieLoftSectionSource,
} from "@automovie/interface";

import { active } from "../../engineLoftSectionConnect/active";
import { endpoint as readEndpoint } from "../../engineLoftSectionSource/endpoint";
import { validate } from "../../engineLoftSectionSource/validate";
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
  const source: IAutoMovieLoftSectionSource.ISource | null = validate(
    chain,
    lo,
    hi,
  );
  const span: IAutoMovieLoftSectionConnect.ISpan | null = active(
    chain,
    station,
  );
  if (span !== null)
    return span.kind === "basis" ? null : { kind: "span", span };
  const layer: IAutoMovieLoftChain.ILayer | undefined = chain.layers.find(
    (value: IAutoMovieLoftChain.ILayer): boolean => value.y === station,
  );
  const endpoint: IAutoMovieLoftSectionSource.IEndpoint | null =
    layer === undefined ? null : readEndpoint(layer);
  if (endpoint !== null) return { kind: "family", field: endpoint.field };
  if (
    chain.layers[lo] !== layer &&
    chain.layers[hi] !== layer &&
    (readEndpoint(chain.layers[lo]!) !== null ||
      readEndpoint(chain.layers[hi]!) !== null)
  )
    throw new Error(
      "An explicit native boundary has no declared adjoining generating field.",
    );
  if (source !== null) return { kind: "source", data: source.data };
  return null;
}
