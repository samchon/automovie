import type { IAutoMovieCompilerContentKey } from "@automovie/interface";

import type { IAsked } from "./IAsked";
import type { IQuery } from "./IQuery";
import type { IStore } from "./IStore";
import { localVersionOf } from "./localVersionOf";
import { ownInput } from "./ownInput";
import { versionOf } from "./versionOf";

/** Take version and identity of the input of a call, excluding any hint via `query.key`. */
export function readInput(
  store: IStore,
  query: IQuery,
  key: IAutoMovieCompilerContentKey<unknown>,
  projected?: Pick<ReadonlySet<object>, "has">,
  local: boolean = false,
): IAsked {
  // A caller can supply the input through an accessor. The address, identity
  // and live optimization hints must all describe the same read.
  const { input } = key;
  const canonical: unknown = query.key ? query.key(input) : input;
  const version: string = local
    ? localVersionOf(canonical, store, projected)
    : versionOf(canonical, store, projected);
  const identity = query.identity ? query.identity(input) : version;
  return {
    version,
    identity,
    own: () => {
      const owned = ownInput(store, canonical, projected);
      if (owned.sawAccessor) {
        // A getter can return A for encoding, B for the unit and A again
        // for ownership. A projected key need not contain the unit fields.
        const ownedVersion: string = local
          ? localVersionOf(owned.key.input, store, projected)
          : versionOf(owned.key.input, store, projected);
        if (ownedVersion !== version ||
            (!query.key && query.identity && query.identity(owned.key.input) !== identity))
          throw new TypeError("Unstable getter changed compiler input while reading");
      }
      return owned;
    },
    ...(query.key ? { live: { input } } : {}),
  };
}
