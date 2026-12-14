import type {
  IAutoMovieBuiltConnector,
  IAutoMovieBuiltEnvironment,
  IAutoMovieConnectorSectionAt,
} from "@automovie/interface";

import { connectorSection } from "./connectorSection";
import { requireConnector } from "./requireConnector";

export function connectorSectionAt(
  environment: IAutoMovieBuiltEnvironment,
  connectorId: string,
  at: number,
): IAutoMovieConnectorSectionAt {
  const connector: IAutoMovieBuiltConnector = requireConnector(
    environment,
    connectorId,
  );
  if (at < 0 || at > 1)
    throw new Error(
      `connector "${connectorId}" of built environment "${environment.id}" can only be sectioned within [0, 1], but was asked at ${at}`,
    );
  const section: IAutoMovieConnectorSectionAt | null = connectorSection(
    connector,
    at,
  );
  if (section === null)
    throw new Error(
      `connector "${connectorId}" of built environment "${environment.id}" states no usable section`,
    );
  return section;
}
