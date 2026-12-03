import type {
  IAutoMovieServiceNode,
  IAutoMovieServicePort,
  IAutoMovieServiceSystem,
} from "@automovie/interface";

/*
 * The medium a floor drain is allowed to discharge into.
 */
export const WASTE_MEDIUM: string = "waste-water";

/*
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
      system.medium === WASTE_MEDIUM
    );
  });
}
