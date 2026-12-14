import type {
  IAutoMovieBuiltConnector,
  IAutoMovieConnectorSectionAt,
} from "@automovie/interface";

import { connectorSection } from "../built-connector/connectorSection";

/**
 * The sections of a connector between two route fractions: at both ends and
 * at every station strictly between. A varying section is linear between
 * stations, so its extremes over the interval are among these.
 */
export function sectionsBetween(
  connector: IAutoMovieBuiltConnector,
  low: number,
  high: number,
): IAutoMovieConnectorSectionAt[] {
  const sections: IAutoMovieConnectorSectionAt[] = [low, high].map(
    (at: number): IAutoMovieConnectorSectionAt =>
      connectorSection(connector, at) ?? {
        width: Infinity,
        clearHeight: Infinity,
      },
  );
  for (const section of connector.sections ?? [])
    if (low < section.at && section.at < high) sections.push(section);
  return sections;
}
