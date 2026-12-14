import type {
  IAutoMovieServiceNode,
  IAutoMovieServicePort,
  IAutoMovieServiceSystem,
} from "@automovie/interface";

import { SERVICE_WASTE_MEDIUM } from "./SERVICE_WASTE_MEDIUM";

/**
 * The outgoing waste-water ports a node carries, in declaration order.
 */
export function wastePortsOf(
  node: IAutoMovieServiceNode,
  systems: ReadonlyMap<string, IAutoMovieServiceSystem>,
): IAutoMovieServicePort[] {
  return node.ports.filter((port: IAutoMovieServicePort): boolean => {
    const system: IAutoMovieServiceSystem | undefined = systems.get(
      port.system,
    );
    return (
      port.direction === "out" &&
      system !== undefined &&
      system.discipline === "drainage" &&
      system.medium === SERVICE_WASTE_MEDIUM
    );
  });
}
