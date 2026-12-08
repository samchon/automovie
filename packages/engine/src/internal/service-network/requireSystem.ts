import type {
  IAutoMovieServiceNetwork,
  IAutoMovieServiceSystem,
} from "@automovie/interface";

/**
 * A network's system by its identity, refusing one the network lacks.
 */
export function requireSystem(
  network: IAutoMovieServiceNetwork,
  id: string,
): IAutoMovieServiceSystem {
  const system: IAutoMovieServiceSystem | undefined = network.systems.find(
    (candidate: IAutoMovieServiceSystem): boolean => candidate.id === id,
  );
  if (system === undefined)
    throw new Error(`service network "${network.id}" has no system "${id}"`);
  return system;
}
