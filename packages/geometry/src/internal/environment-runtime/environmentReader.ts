import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentGround,
  IAutoMovieEnvironmentReader,
} from "@automovie/interface";

import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { copyPlainContent } from "../plain-content/copyPlainContent";
import { EnvironmentFault } from "./EnvironmentFault";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentAttempt } from "./environmentAttempt";
import { environmentGround } from "./environmentGround";

/**
 * Prepare the reads of an environment at rest.
 *
 * @param tell Hears of each layer and anchor that does not exist, which is left out.
 *   Without it the first one throws.
 */
export function environmentReader(
  state: IEnvironmentState, demand: IAutoMovieEnvironmentReader.IRequest,
  tell: (fault: EnvironmentFault) => void = (fault) => {
  throw fault;
},
): IAutoMovieEnvironmentReader {
  const spaces: Set<string> = new Set(demand.spaces);
  for (const id of spaces) if (!state.layout.spaces.some((s) => s.id === id)) {
    tell(
      new EnvironmentFault(
        ["spaces", demand.spaces.indexOf(id)],
        `Unknown layer ${id}`,
      ),
    );
    spaces.delete(id);
  }
  const available: IPathTree<string, IAutoMovieEnvironmentAnchor> = {
    next: new Map(),
  };
  for (const anchor of state.anchors)
    pathNode(available, anchor.path).value =
    anchor;
  const anchors: IAutoMovieEnvironmentAnchor[] = demand.anchors.flatMap(
    (path, i) => {
      const node = pathNode(available, path);
      const found = node.value;
      if (!found) {
        tell(
          new EnvironmentFault(
            ["anchors", i],
            `Unknown or repeated anchor ${JSON.stringify(path)}`,
          ),
        );
        return [];
      }
      delete node.value;
      return copyPlainContent(found);
    },
  );
  const sample = environmentGround(state.patches, spaces);
  const read = (
    point: IAutoMovieEnvironmentGround.IPoint,
  ): ReturnType<IAutoMovieEnvironmentReader["read"]> =>
    environmentAttempt("environment.ground", (told) => sample(point, told));
  return { anchors, read, batch: (points) => points.map(read) };
}
