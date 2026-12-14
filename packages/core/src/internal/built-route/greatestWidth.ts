import type {
  IAutoMovieBuiltConnector,
  IAutoMovieConnectorSectionAt,
} from "@automovie/interface";

import { sectionsBetween } from "./sectionsBetween";

/**
 * The greatest usable width of a connector between two route fractions.
 */
export function greatestWidth(
  connector: IAutoMovieBuiltConnector,
  low: number,
  high: number,
): number {
  return Math.max(
    ...sectionsBetween(connector, low, high).map(
      (section: IAutoMovieConnectorSectionAt): number => section.width,
    ),
  );
}
