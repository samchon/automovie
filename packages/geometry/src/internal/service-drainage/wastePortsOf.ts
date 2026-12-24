import type {
  IAutoMovieServiceNetwork,
  IAutoMovieServiceNode,
  IAutoMovieServicePort,
  IAutoMovieServiceSystem,
} from "@automovie/interface";

import { carriesLiquid } from "./carriesLiquid";

/**
 * The outgoing ports by which a node gives a liquid to a system that takes it to
 * its root, in declaration order.
 */
export function wastePortsOf(
  node: IAutoMovieServiceNode,
  systems: ReadonlyMap<string, IAutoMovieServiceSystem>,
  media: IAutoMovieServiceNetwork["media"],
): IAutoMovieServicePort[] {
  return node.ports.filter((port: IAutoMovieServicePort): boolean => {
    const system: IAutoMovieServiceSystem | undefined = systems.get(
      port.system,
    );
    return (
      port.direction === "out" &&
      system !== undefined &&
      system.flow === "to-root" &&
      carriesLiquid(system, media)
    );
  });
}
