import type {
  IAutoMovieCompilerLocation,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerReference,
  IAutoMovieDeclaration,
} from "@automovie/interface";

import { collectionKey, type IForest, type IMember, type IRoot, type ISelection, rootKey, selectChild } from "../inputs";
import type { ICursor } from "./ICursor";

export function advance(
  forest: IForest,
  from: ICursor,
  segments: readonly (string | number)[],
  selection: ISelection,
  iteration?: number,
): ICursor {
  let { root, data, scope }: ICursor = from;
  const sources: IAutoMovieCompilerLocation[] = [...from.sources];
  for (const segment of segments) {
    // Named rows keep their authored path even if the array was reordered.
    const key = Array.isArray(data) && typeof segment === "string"
      ? selectChild(data, { id: segment }, selection) : segment;
    data = key !== undefined && key !== -1 && data !== null && data !== undefined && Object.hasOwn(data, key)
      ? (data as Record<PropertyKey, unknown>)[key] : undefined;
    if (!root || data === null || typeof data !== "object") continue;
    const location: IAutoMovieCompilerLocation | undefined = root.locations.get(data);
    if (location) sources.push(location);
    scope = root.scopes.get(data) ?? scope;
    if (!("type" in data) || data.type !== "reference") continue;
    const ref: IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]> =
      data as IAutoMovieCompilerReference<IAutoMovieDeclaration["type"]>;
    let home: readonly IAutoMovieCompilerOwner[] = ref.scope ?? scope;
    for (;;) {
      const member: IMember | undefined = forest.collections.get(collectionKey(ref.target, home))?.members.get(ref.id);
      if (member) {
        const target: IRoot | undefined = forest.roots.get(rootKey(home[0] ?? member));
        // An explicit path can enter an entirely different inline owner.
        // Preserve each enclosing site that was not already traversed.
        let shared: number = 0;
        while (shared + 1 < member.sources.length && sources.includes(member.sources[shared])) ++shared;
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
    root, data, scope, sources, segments: [...from.segments, ...segments],
    iterations: iteration === undefined ? from.iterations : [...from.iterations, iteration],
  };
}
