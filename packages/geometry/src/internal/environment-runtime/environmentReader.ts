import type {
  IAutoMovieEnvironmentAnchor, IAutoMovieEnvironmentGround, IAutoMovieEnvironmentReader,
} from "@automovie/interface";

import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import type { IEnvironmentState } from "./IEnvironmentState";
import { environmentAttempt } from "./environmentAttempt";
import { environmentGround } from "./environmentGround";

export function environmentReader(
  state: IEnvironmentState, demand: IAutoMovieEnvironmentReader.IRequest,
): IAutoMovieEnvironmentReader {
  const spaces: Set<string> = new Set(demand.spaces);
  if (spaces.size !== demand.spaces.length) throw new RangeError("Duplicate layer");
  for (const id of spaces)
    if (!state.layout.spaces.some((s) => s.id === id)) throw new RangeError(`Unknown layer ${id}`);
  const available: IPathTree<string, IAutoMovieEnvironmentAnchor> = { next: new Map() };
  for (const anchor of state.anchors) pathNode(available, anchor.path).value = anchor;
  const anchors: IAutoMovieEnvironmentAnchor[] = demand.anchors.map((path) => {
    const node = pathNode(available, path);
    const found = node.value;
    if (!found) throw new RangeError(`Unknown or repeated anchor ${JSON.stringify(path)}`);
    delete node.value;
    return structuredClone(found);
  });
  const sample = environmentGround(state.patches, spaces);
  const read = (point: IAutoMovieEnvironmentGround.IPoint): ReturnType<IAutoMovieEnvironmentReader["read"]> =>
    environmentAttempt("environment.ground", () => sample(point));
  return { anchors, read, batch: (points) => points.map(read) };
}
