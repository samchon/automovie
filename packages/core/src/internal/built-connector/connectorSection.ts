import type {
  IAutoMovieBuiltConnector,
  IAutoMovieConnectorSection,
  IAutoMovieConnectorSectionAt,
} from "@automovie/interface";

import { prepareSegment } from "../keyframes/keyframeSearch/prepareSegment";

export function connectorSection(
  connector: IAutoMovieBuiltConnector,
  at: number,
): IAutoMovieConnectorSectionAt | null {
  const sections: readonly IAutoMovieConnectorSection[] =
    connector.sections ?? [];
  if (sections.length === 0)
    return connector.width === undefined || connector.clearHeight === undefined
      ? null
      : { width: connector.width, clearHeight: connector.clearHeight };
  // The last section is held past its end, so the search counts one end more.
  const index: number = prepareSegment(
    sections.length + 1,
    (i: number): number => sections[i]!.at,
    "next",
  )(at);
  const from: IAutoMovieConnectorSection = sections[index]!;
  const to: IAutoMovieConnectorSection = sections[index + 1] ?? from;
  const span: number = to.at - from.at;
  const ratio: number = span <= 0 ? 0 : (at - from.at) / span;
  return {
    width: from.width + (to.width - from.width) * ratio,
    clearHeight: from.clearHeight + (to.clearHeight - from.clearHeight) * ratio,
  };
}
