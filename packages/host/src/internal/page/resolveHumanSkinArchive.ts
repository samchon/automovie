import * as path from "node:path";

import { type IResolvedHumanSkinArchive } from "./IResolvedHumanSkinArchive";

/**
 * Locate one content-addressed prepared-skin archive in a production.
 *
 * The store partitions archives by preparation version before identity, so a
 * version change never collides with a previous archive:
 * `<root>/node_modules/.cache/automovie/human-skin/<version>/<hash>`. The
 * caller validates both parts against the route grammar; this function owns
 * only the layout. Writers create `folder` lazily.
 */
export function resolveHumanSkinArchive(
  root: string,
  version: string,
  hash: string,
): IResolvedHumanSkinArchive {
  const folder: string = path.join(
    root,
    "node_modules",
    ".cache",
    "automovie",
    "human-skin",
    version,
  );
  return { folder, file: path.join(folder, hash) };
}
