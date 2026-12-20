import type {
  IAutoMovieServiceNetwork,
  IAutoMovieServiceNode,
  IAutoMovieServicePort,
} from "@automovie/interface";

import { indexServicePorts } from "./indexServicePorts";

/** Index the first source record of every declared service port. */
export function portRecords(
  network: IAutoMovieServiceNetwork,
): Map<string, IAutoMovieServicePort> {
  return indexServicePorts(
    network,
    (
      _node: IAutoMovieServiceNode,
      port: IAutoMovieServicePort,
    ): IAutoMovieServicePort =>
      port,
  );
}
