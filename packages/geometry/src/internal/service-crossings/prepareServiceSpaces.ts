import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieBuiltSpace,
  IAutoMovieVector3,
} from "@automovie/interface";

import { builtSpaceStatesVolume } from "../built-space-volume/builtSpaceStatesVolume";
import { builtSpaceSubtree } from "../built-space-volume/builtSpaceSubtree";
import { prepareBuiltSpaceContainment } from "../built-space-volume/prepareBuiltSpaceContainment";

/** Bind a volume once for all nodes, ports and route points in one validation. */
export function prepareServiceSpaces(environment: IAutoMovieBuiltEnvironment) {
  const located = environment.spaces.filter(builtSpaceStatesVolume);
  const readers = new Map<IAutoMovieBuiltSpace, ReturnType<typeof prepareBuiltSpaceContainment>>();
  const branches = new Map<string, IAutoMovieBuiltSpace[]>();
  function contains(id: string, point: IAutoMovieVector3): boolean {
    let branch = branches.get(id);
    if (!branch) {
      const ids = new Set(builtSpaceSubtree(environment.spaces, id));
      branch = located.filter((space) => ids.has(space.id));
      branches.set(id, branch);
    }
    // A purely logical branch constrains no physical placement.
    if (!branch.length) return true;
    for (const space of branch) {
      let read = readers.get(space);
      if (!read) {
        read = prepareBuiltSpaceContainment(space);
        readers.set(space, read);
      }
      if (read(point)) return true;
    }
    return false;
  }
  return { located, contains };
}
