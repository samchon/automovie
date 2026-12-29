import type { IAutoMovieEnvironmentSpaceLink, IAutoMoviePartSpace } from "@automovie/interface";

import type { AutoMovieEnvironmentWorkLine } from "../../templates/work-line/AutoMovieEnvironmentWorkLine";
import { AutoMovieEnvironmentNetwork } from "../../templates/network/AutoMovieEnvironmentNetwork";

export function declareWorkLine(
  props: AutoMovieEnvironmentWorkLine.IProps,
): IAutoMoviePartSpace {
  const { id, load: { by, ...load }, stations } = props;
  const port = ({ cell, wait }: AutoMovieEnvironmentWorkLine.IStation): [string, string] =>
    [cell.name, wait];
  const links: IAutoMovieEnvironmentSpaceLink[] = stations.slice(1).map((station, i) => ({
    id: station.cell.name,
    from: port(stations[i]!),
    to: port(station),
    direction: "forward",
  }));
  return AutoMovieEnvironmentNetwork.compose({
    id, links,
    nodes: [
      ...stations.map(({ cell }) => cell),
      { ...load, place: { on: port(stations[0]), ...(by === undefined ? {} : { by }) } },
    ],
  });
}
