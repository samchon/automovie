import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieLoftChain } from "../../../../geometry/loft/IAutoMovieLoftChain";
import * as AutoMovieGeometryLoftChainSamplingOperations from "../../../../operations/AutoMovieGeometryLoftChainSamplingOperations";
import * as AutoMovieGeometryLoftOperations from "../../../../operations/AutoMovieGeometryLoftOperations";
import * as AutoMovieGeometryLoftSectionConnectOperations from "../../../../operations/AutoMovieGeometryLoftSectionConnectOperations";
import * as AutoMovieGeometryLoftSectionSourceOperations from "../../../../operations/AutoMovieGeometryLoftSectionSourceOperations";
import * as AutoMovieGeometryResultOperations from "../../../../operations/AutoMovieGeometryResultOperations";
import type { Owner } from "../Owner";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const active = AutoMovieGeometryLoftSectionConnectOperations.active;
const readEndpoint = AutoMovieGeometryLoftSectionSourceOperations.endpoint;
const validate = AutoMovieGeometryLoftSectionSourceOperations.validate;
const readLoftChainLayerBracket = AutoMovieGeometryLoftOperations.readLoftChainLayerBracket;
const admitLayerStation = AutoMovieGeometryLoftChainSamplingOperations.admitLayerStation;

/**
 * Select the admitted section owner of a station.
 *
 * Validates explicit ownership before choosing the span law. Returns `null`
 * without an owner.
 */
export function owner(
  chain: IAutoMovieLoftChain,
  station: number,
  admittedBracket?: readonly [number, number],
): IAutoMovieResult<Owner | null, IAutoMovieGeometryError, null> {
  if (admittedBracket === undefined) {
    const admitted = admitLayerStation(chain, station);
    if (!admitted.success) return admitted;
  }
  const [lo, hi] = admittedBracket ?? readLoftChainLayerBracket(chain, station);
  const source = validate(chain, lo, hi);
  if (!source.success) return source;
  const result = active(chain, station);
  if (!result.success) return result;
  const span = result.value;
  if (span !== null)
    return { success: true, value: span.kind === "basis" ? null : { kind: "span", span } };
  // Only the two bracketing layers can own this station, including the top.
  const layer: IAutoMovieLoftChain.ILayer | undefined =
    chain.layers[lo]!.y === station
      ? chain.layers[lo]
      : chain.layers[hi]!.y === station
        ? chain.layers[hi]
        : undefined;
  if (layer !== undefined) {
    const endpoint = readEndpoint(layer);
    if (!endpoint.success) return endpoint;
    if (endpoint.value !== null)
      return { success: true, value: { kind: "family", field: endpoint.value.field } };
  }
  if (
    chain.layers[lo] !== layer &&
    chain.layers[hi] !== layer &&
    (chain.layers[lo]!.sectionSource !== undefined ||
      chain.layers[hi]!.sectionSource !== undefined)
  )
    return refuseGeometry(
      "surface",
      "An explicit native boundary has no declared adjoining generating field.",
      { path: "$input.sectionSpans", value: station },
    );
  return {
    success: true,
    value: source.value === null
      ? null
      : { kind: "source", data: source.value.data },
  };
}
