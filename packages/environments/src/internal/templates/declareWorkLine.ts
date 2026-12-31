import type { IAutoMovieEnvironmentSpaceLink, IAutoMoviePartSpace } from "@automovie/interface";

import type { AutoMovieEnvironmentWorkLine } from "../../templates/work-line/AutoMovieEnvironmentWorkLine";
import { AutoMovieEnvironmentNetwork } from "../../templates/network/AutoMovieEnvironmentNetwork";
import { childFields } from "./childFields";

export function declareWorkLine(
  props: AutoMovieEnvironmentWorkLine.IProps,
): IAutoMoviePartSpace {
  const { id, load, stations } = props;
  const { by } = load;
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
      { ...childFields(load), place: { on: port(stations[0]), ...(by === undefined ? {} : { by }) } },
    ],
  });
}
