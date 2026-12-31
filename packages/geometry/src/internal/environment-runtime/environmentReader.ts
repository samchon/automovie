import type {
  IAutoMovieEnvironmentAnchor,
  IAutoMovieEnvironmentGround,
  IAutoMovieEnvironmentReader,
} from "@automovie/interface";

import type { IPathTree } from "../path-tree/IPathTree";
import { pathNode } from "../path-tree/pathNode";
import { pathValue } from "../path-tree/pathValue";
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
  tell: (fault: EnvironmentFault) => void = (fault) => { throw fault; },
  queries?: IQueries,
): IAutoMovieEnvironmentReader {
  // A prepared reader needs only the selected ground functions after admission.
  const selected: Map<string, ReturnType<typeof environmentGround> | undefined> = new Map();
  const spaces: Set<string> | undefined = queries ? undefined : new Set();
  let unknown: Set<string> | undefined;
  let known: Set<string> | undefined;
  if (!queries && demand.spaces.length) {
    known = new Set();
    for (const space of state.layout.spaces) known.add(space.id);
  }
  for (const [index, id] of demand.spaces.entries()) {
    if (selected.has(id) || spaces?.has(id) || unknown?.has(id)) continue;
    if (queries ? queries.spaceOf(id) : known!.has(id)) {
      if (queries) selected.set(id, undefined);
      else spaces!.add(id);
    } else {
      tell(new EnvironmentFault(["spaces", index], `Unknown layer ${id}`));
      (unknown ??= new Set()).add(id);
    }
  }
  const seen = new Set<string>();
  let available: IPathTree<string, IAutoMovieEnvironmentAnchor> | undefined;
  if (!queries && demand.anchors.length) {
    available = { next: new Map() };
    for (const anchor of state.anchors) pathNode(available, anchor.path).value ??= anchor;
  }
  const anchors: IAutoMovieEnvironmentAnchor[] = demand.anchors.flatMap(
    (path, i) => {
      const key = JSON.stringify(path);
      const found = seen.has(key) ? undefined
        : queries ? queries.anchorOf(path) : pathValue(available!, path);
      if (!found) {
        tell(
          new EnvironmentFault(
            ["anchors", i],
            `Unknown or repeated anchor ${JSON.stringify(path)}`,
          ),
        );
        return [];
      }
      seen.add(key);
      return copyPlainContent(found);
    },
  );
  // Keep all space and anchor findings even if a ground fails to prepare.
  if (queries) {
    for (const id of selected.keys()) selected.set(id, queries.groundOf(id));
  } else if (spaces?.size) {
    const standalone = environmentGround(state.patches, spaces);
    for (const id of spaces) selected.set(id, standalone);
  }
  const sample = (
    point: IAutoMovieEnvironmentGround.IPoint,
    told: (fault: EnvironmentFault) => void,
  ): IAutoMovieEnvironmentGround | null => {
    const ground = selected.get(point.spaceId);
    if (!ground) {
      throw new RangeError("Select a prepared space and a finite world point");
    }
    return ground(point, told);
  };
  const read = (
    point: IAutoMovieEnvironmentGround.IPoint,
  ): ReturnType<IAutoMovieEnvironmentReader["read"]> =>
    environmentAttempt("environment.ground", (told) => sample(point, told));
  return { anchors, read, batch: (points) => points.map(read) };
}

interface IQueries {
  readonly spaceOf: (spaceId: string) => IEnvironmentState["layout"]["spaces"][number] | undefined;
  readonly anchorOf: (path: readonly string[]) => IAutoMovieEnvironmentAnchor | undefined;
  readonly groundOf: (spaceId: string) => ReturnType<typeof environmentGround>;
}
