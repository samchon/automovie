import type {
  IAutoMovieBuiltConnector,
  IAutoMovieConnectorSectionAt,
} from "@automovie/interface";

import { sectionsBetween } from "./sectionsBetween";

/**
 * The least usable width and the least clear height of a connector between
 * two route fractions.
 */
export function leastSection(
  connector: IAutoMovieBuiltConnector,
  low: number,
  high: number,
): IAutoMovieConnectorSectionAt {
  const sections: IAutoMovieConnectorSectionAt[] = sectionsBetween(
    connector,
    low,
    high,
  );
  return {
    width: Math.min(
      ...sections.map(
        (section: IAutoMovieConnectorSectionAt): number => section.width,
      ),
    ),
    clearHeight: Math.min(
      ...sections.map(
        (section: IAutoMovieConnectorSectionAt): number => section.clearHeight,
      ),
    ),
  };
}
