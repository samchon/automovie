import type {
  IAutoMovieServiceNetwork,
  IAutoMovieServiceNode,
} from "@automovie/interface";

import { indexServicePorts } from "./indexServicePorts";

/** Index the first owner node of every declared service port. */
export function portOwners(
  network: IAutoMovieServiceNetwork,
): Map<string, IAutoMovieServiceNode> {
  return indexServicePorts(
    network,
    (node: IAutoMovieServiceNode): IAutoMovieServiceNode => node,
  );
}
