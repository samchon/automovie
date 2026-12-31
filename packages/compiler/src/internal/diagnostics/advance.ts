import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
  IAutoMovieWorkObserver,
} from "@automovie/interface";

import type { IMember } from "../records/inputs/IMember";
import type { ISelection } from "../records/inputs/ISelection";
import { collectionKey } from "../records/inputs/collectionKey";
import { rootKey } from "../records/inputs/rootKey";
import { selectChild } from "../records/inputs/selectChild";
import type { ICursor } from "./ICursor";
import type { IDeclared } from "./IDeclared";

export function advance(
  forest: IDeclared,
  from: ICursor,
  segments: readonly (string | number)[],
  selection: ISelection,
  iteration?: number,
  sourcePath: readonly (string | number)[] = segments,
  work?: IAutoMovieWorkObserver,
): ICursor {
  let { root, data, scope }: ICursor = from;
  let ordinal: number | undefined;
  const sources: IAutoMovieCompilerLocation[] = [...from.sources];
  for (const segment of sourcePath) {
    work?.debit("operations");
    ordinal = typeof segment === "string" && data !== null && typeof data === "object"
      ? root?.orders?.get(data)?.get(segment)
      : undefined;
    // Named rows keep their authored path even if the array was reordered.
    const key = Array.isArray(data) && typeof segment === "string"
      ? selectChild(data, { id: segment }, selection, work)
      : segment;
    data = key !== undefined && data !== null && data !== undefined && Object.hasOwn(data, key)
      ? (data as Record<PropertyKey, unknown>)[key] : undefined;
    if (!root || data === null || typeof data !== "object") continue;
    const location: IAutoMovieCompilerLocation | undefined = root.locations.get(
      data,
    );
    if (location) sources.push(location);
    scope = root.scopes.get(data) ?? scope;
    if (!("type" in data) || data.type !== "reference") continue;
    const ref: IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]> =
      data as IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>;
    let home: readonly IAutoMovieCompilerOwner[] = ref.scope ?? scope;
    for (;;) {
      work?.debit("dependencies");
      const member: IMember | undefined = forest.collections.get(collectionKey(ref.target, home))?.members.get(
        ref.id,
      );
      if (member) {
        const target: ICursor["root"] = forest.roots.get(
          rootKey(forest.kinds, home[0] ?? member),
        );
        // An explicit path can enter an entirely different inline owner.
        // Preserve each enclosing site that was not already traversed.
        let shared: number = 0;
        while (
          shared + 1 < member.sources.length &&
          sources.includes(member.sources[shared])
        )
          ++shared;
        sources.push(...member.sources.slice(shared));
        scope = [...home, { type: member.type, id: member.id }];
        root = target;
        data = member.data;
        break;
      }
      if (ref.scope || !home.length) break;
      home = home.slice(0, -1);
    }
  }
  return {
    root,
    data,
    scope,
    sources,
    segments: [...from.segments, ...segments],
    ...(ordinal !== undefined && { ordinal }),
    iterations: iteration === undefined
      ? from.iterations
      : [...from.iterations, iteration],
  };
}
