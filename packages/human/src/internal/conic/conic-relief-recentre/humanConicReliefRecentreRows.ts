import type { IAutoMovieLoftRelief } from "@automovie/interface";

import type { AutoMovieHumanConicReliefRecentre } from "../../../generation/body/surface/AutoMovieHumanConicReliefRecentre";
import type { IHumanConicReliefRecentreRowsResult } from "./IHumanConicReliefRecentreRowsResult";

/**
 * The stations a net's targets are sampled at: `samples` per span, at the spans' interior, kept where both walls stand.
 */
export function humanConicReliefRecentreRows(
  props: AutoMovieHumanConicReliefRecentre.IProps,
  net: IAutoMovieLoftRelief,
): IHumanConicReliefRecentreRowsResult {
  const count: number = (props.samples ?? 4) * (net.rows - 3);
  const [from, to]: [number, number] = [
    Math.max(props.stored.stations[0], props.made.stations[0]),
    Math.min(props.stored.stations[1], props.made.stations[1]),
  ];
  const [stations, parameters]: [number[], number[]] = [[], []];
  for (let i: number = 0; i < count; ++i) {
    const share: number = (i + 0.5) / count;
    const s: number = net.stations.start +
      (net.stations.end -
      net.stations.start) * share;
    if (s <= from || s >= to) continue;
    stations.push(s);
    parameters.push(share * (net.rows - 3));
  }
  return { stations, parameters, skipped: count - stations.length };
}
