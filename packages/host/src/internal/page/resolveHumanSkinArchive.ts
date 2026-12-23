import { AutoMovieCompiler } from "@automovie/compiler";
import * as path from "node:path";

import { readProductionLayout } from "../production/layout/readProductionLayout";
import { type IResolvedHumanSkinArchive } from "./IResolvedHumanSkinArchive";

/**
 * Locate one content-addressed prepared-skin archive in a production.
 *
 * The store partitions archives by preparation version before identity, so a
 * version change never collides with a previous archive:
 * `human-skin/<version>/<hash>` in the layout's cache. The
 * caller validates both parts against the route grammar; this function owns
 * the layout and the compiler supplies the source-specific address. Writers create `folder` lazily.
 */
export function resolveHumanSkinArchive(
  root: string,
  version: string,
  hash: string,
  sdkIdentity: string,
): IResolvedHumanSkinArchive {
  const folder: string = path.join(
    readProductionLayout(root).cache("human-skin"),
    version,
  );
  const address: string = AutoMovieCompiler.skinAddress(`sha256:${hash}`, sdkIdentity);
  return { folder, file: path.join(folder, address.slice("sha256:".length)) };
}
