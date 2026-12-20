import { AutoMovieGeometrySolidChain } from "@automovie/geometry";
import type {
  IAutoMovieHumanBodyTree,
  IAutoMovieLoftChain,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import type { HumanBodyBoundaryRequest } from "./HumanBodyBoundaryRequest";
import type { IHumanBodyBoundarySampler } from "./IHumanBodyBoundarySampler";
import { readHumanBodyBoundary } from "./readHumanBodyBoundary";

/**
 * Scope the chain index and successful surface bindings to one immutable
 * publication. Unknown point callbacks still run at every occurrence.
 * A new trim, placement or source requires a new reader. Drop the closure to
 * release its bindings. An empty request does no preparation.
 */
export function prepareHumanBodyBoundary(
  publication: IAutoMovieHumanBodyTree.IOutput,
  sample?: IHumanBodyBoundarySampler,
  reusable?: ReadonlySet<IAutoMovieLoftChain>,
): (
  requests: readonly HumanBodyBoundaryRequest[],
) => ReturnType<typeof readHumanBodyBoundary> {
  let owners: Map<string, IAutoMovieLoftChain | null> | undefined;
  const surfaces: Map<IAutoMovieLoftChain, IAutoMovieSolidSurface> = new Map();
  return (
    requests: readonly HumanBodyBoundaryRequest[],
  ): ReturnType<typeof readHumanBodyBoundary> =>
    readHumanBodyBoundary(publication, requests, owner, bind, sample, reusable);

  function owner(name: string): IAutoMovieLoftChain | null | undefined {
    if (owners === undefined) {
      owners = new Map();
      for (const chain of publication.chains)
        owners.set(chain.name, owners.has(chain.name) ? null : chain);
    }
    return owners.get(name);
  }

  function bind(
    chain: IAutoMovieLoftChain,
  ): ReturnType<typeof AutoMovieGeometrySolidChain.surface> {
    const existing: IAutoMovieSolidSurface | undefined = surfaces.get(chain);
    if (existing !== undefined) return { success: true, value: existing };
    const made: ReturnType<typeof AutoMovieGeometrySolidChain.surface> = AutoMovieGeometrySolidChain.surface(
      chain,
    );
    if (made.success && made.warnings === undefined)
      surfaces.set(chain, made.value);
    return made;
  }
}
