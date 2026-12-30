import type { IAutoMovieCompilerContentKey } from "@automovie/interface";

import type { IAsked } from "./IAsked";
import type { IQuery } from "./IQuery";
import type { IStore } from "./IStore";
import { ownInput } from "./ownInput";
import { versionOf } from "./versionOf";

/** Take version and identity of the input of a call, excluding any hint via `query.key`. */
export function readInput(
  store: IStore,
  query: IQuery,
  key: IAutoMovieCompilerContentKey<unknown>,
  projected?: Pick<ReadonlySet<object>, "has">,
): IAsked {
  const canonical: unknown = query.key ? query.key(key.input) : key.input;
  const version: string = versionOf(canonical, store);
  return {
    version,
    identity: query.identity ? query.identity(key.input) : version,
    own: () => {
      const owned = ownInput(store, canonical, projected);
      if (owned.sawAccessor && versionOf(owned.key.input, store) !== version)
        throw new TypeError("Unstable getter changed compiler input while reading");
      return owned;
    },
    ...(query.key ? { live: key } : {}),
  };
}
