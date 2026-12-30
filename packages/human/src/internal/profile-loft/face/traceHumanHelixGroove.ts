import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";

import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { findRowByPlace } from "../shared-topology/findRowByPlace";
import {
  type IHumanJoinSite,
  humanJoinSite,
  humanSkinGenerator,
} from "./intersectHumanSkinStrip";

/** Follow the groove only where its near wall cuts into the scapha. */
export function traceHumanHelixGroove(
  ear: IHumanSkinSketch,
  groove: IHumanSkinSketch,
  columns: Float64Array,
  right: boolean,
): (IHumanJoinSite | undefined)[] {
  const turns = groove.helixTurns;
  if (!turns) return Array.from(columns, () => undefined);
  const floor = humanSkinGenerator(groove, 0);
  const roof = humanSkinGenerator(groove, groove.rows[0]!.length / 2);
  return Array.from(columns, (column) => {
    const turn = column / ear.rows[0]!.length;
    if (turn < turns[0]! || turn > turns.at(-1)!) return undefined;
    const station = findRowByPlace(turns, turn);
    const point = floor(station);
    const axis = V.sub(roof(station), point);
    const surface = humanSkinGenerator(ear, column)(13.5);
    const distance = V.dot(V.sub(surface, point), axis);
    if (distance <= 0 || distance >= V.dot(axis, axis)) return undefined;
    return humanJoinSite(groove, point, station, 0, right);
  });
}
