import type {
  IAutoMovieBuiltConnector,
  IAutoMovieConnectorSection,
  IAutoMovieConnectorSectionAt,
} from "@automovie/interface";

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
  let index: number = 0;
  while (index + 1 < sections.length && sections[index + 1]!.at <= at)
    index += 1;
  const from: IAutoMovieConnectorSection = sections[index]!;
  const to: IAutoMovieConnectorSection = sections[index + 1] ?? from;
  const span: number = to.at - from.at;
  const ratio: number = span <= 0 ? 0 : (at - from.at) / span;
  return {
    width: from.width + (to.width - from.width) * ratio,
    clearHeight: from.clearHeight + (to.clearHeight - from.clearHeight) * ratio,
  };
}
