import {
  IAutoMovieBuiltConnector,
  IAutoMovieConnectorSection,
  IAutoMoviePropBox,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IAutoMovieConnectorSectionAt } from "@automovie/interface";
import { AutoMovieEngineBuiltEnvironment } from "../../architecture/AutoMovieEngineBuiltEnvironment";

/*
 * Axis-aligned volumes a connector's route sweeps at its usable size.
 */
export function connectorCorridors(
  connector: IAutoMovieBuiltConnector,
): IAutoMoviePropBox[] {
  const route: readonly IAutoMovieVector3[] = connector.route;
  const cumulative: number[] = [0];
  for (let index: number = 0; index + 1 < route.length; ++index) {
    const from: IAutoMovieVector3 = route[index]!;
    const to: IAutoMovieVector3 = route[index + 1]!;
    cumulative.push(
      cumulative[index]! +
        Math.hypot(to.x - from.x, to.y - from.y, to.z - from.z),
    );
  }
  const total: number = cumulative[cumulative.length - 1]!;
  // Whether a section is stated is a property of the record alone, so one probe
  // settles it for every station read below.
  if (total <= 0 || AutoMovieEngineBuiltEnvironment.connectorSection(connector, 0) === null) return [];
  const stations: readonly IAutoMovieConnectorSection[] =
    connector.sections ?? [];
  const boxes: IAutoMoviePropBox[] = [];
  for (let index: number = 0; index + 1 < route.length; ++index) {
    const from: IAutoMovieVector3 = route[index]!;
    const to: IAutoMovieVector3 = route[index + 1]!;
    const start: number = cumulative[index]! / total;
    const end: number = cumulative[index + 1]! / total;
    let half: number = -Infinity;
    let clearHeight: number = -Infinity;
    for (const at of [
      start,
      end,
      ...stations
        .filter(
          (station: IAutoMovieConnectorSection): boolean =>
            station.at > start && station.at < end,
        )
        .map((station: IAutoMovieConnectorSection): number => station.at),
    ]) {
      const section: IAutoMovieConnectorSectionAt = AutoMovieEngineBuiltEnvironment.connectorSection(
        connector,
        at,
      )!;
      half = Math.max(half, section.width / 2);
      clearHeight = Math.max(clearHeight, section.clearHeight);
    }
    boxes.push({
      min: {
        x: Math.min(from.x, to.x) - half,
        y: Math.min(from.y, to.y),
        z: Math.min(from.z, to.z) - half,
      },
      max: {
        x: Math.max(from.x, to.x) + half,
        y: Math.max(from.y, to.y) + clearHeight,
        z: Math.max(from.z, to.z) + half,
      },
    });
  }
  return boxes;
}
