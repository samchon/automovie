import type {
  IAutoMovieBuiltConnector,
  IAutoMovieConnectorLanding,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

export function validateBuiltConnectorLandings(
  connector: IAutoMovieBuiltConnector,
  path: string,
  spaces: ReadonlySet<string>,
  collector: IAutoMovieViolationAppendSink,
): void {
  const landings: IAutoMovieConnectorLanding[] | undefined = connector.landings;
  if (landings === undefined) return;
  const seen: Set<string> = new Set();
  landings.forEach(
    (landing: IAutoMovieConnectorLanding, index: number): void => {
      const landingPath: string = `${path}.landings[${index}]`;
      if (!spaces.has(landing.space))
        collector.push(
          "type",
          `${landingPath}.space`,
          `connector landing space "${landing.space}" does not resolve`,
          landing.space,
        );
      if (landing.space === connector.from || landing.space === connector.to)
        collector.push(
          "type",
          `${landingPath}.space`,
          `connector landing "${landing.space}" restates an endpoint of connector "${connector.id}"`,
          landing.space,
        );
      if (seen.has(landing.space))
        collector.push(
          "type",
          `${landingPath}.space`,
          `connector landing "${landing.space}" is stated twice`,
          landing.space,
        );
      seen.add(landing.space);
      if (landing.at <= 0 || landing.at >= 1)
        collector.push(
          "range",
          `${landingPath}.at`,
          `a connector landing stops between the run's own ends, so its arc-length fraction must be within (0, 1), but was ${landing.at}`,
          landing.at,
        );
      else if (index > 0 && landing.at <= landings[index - 1]!.at)
        collector.push(
          "range",
          `${landingPath}.at`,
          `connector landings must strictly increase along the route, but ${landing.at} followed ${landings[index - 1]!.at}`,
          landing.at,
        );
    },
  );
}
