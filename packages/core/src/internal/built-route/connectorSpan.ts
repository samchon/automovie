import type {
  IAutoMovieConnectorSectionAt,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IConnectorSpan } from "./IConnectorSpan";
import type { IRouteStop } from "./IRouteStop";
import { leastSection } from "./leastSection";

/**
 * The authored route between two stops of one connector, in travel order.
 */
export function connectorSpan(
  from: IRouteStop,
  to: IRouteStop,
): IConnectorSpan {
  const route: readonly IAutoMovieVector3[] = from.connector.route;
  const lengths: readonly number[] = from.geometry.lengths;
  const total: number = lengths[lengths.length - 1]!;
  const start: number = from.at * total;
  const end: number = to.at * total;
  const inner: IAutoMovieVector3[] = route.filter(
    (_: IAutoMovieVector3, index: number): boolean =>
      Math.min(start, end) < lengths[index]! &&
      lengths[index]! < Math.max(start, end),
  );
  const least: IAutoMovieConnectorSectionAt = leastSection(
    from.connector,
    Math.min(from.at, to.at),
    Math.max(from.at, to.at),
  );
  return {
    points: [from.point, ...(start < end ? inner : inner.reverse()), to.point],
    length: Math.abs(end - start),
    width: least.width,
    clearHeight: least.clearHeight,
  };
}
