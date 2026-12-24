import * as path from "node:path";

import { readProductionLayout } from "../production/layout/readProductionLayout";
import { type IPageArchiveAddress } from "./IPageArchiveAddress";
import type { IPageArchiveProducer } from "./IPageArchiveProducer";

/**
 * Locate one content-addressed archive in a production.
 *
 * The store partitions the archives of a producer by preparation version
 * before identity, so a version change never collides with a previous archive:
 * `<producer's folder>/<version>/<hash>` in the layout's cache. The caller
 * validates both parts against the route grammar; this function owns the
 * layout and the producer supplies the address. Writers create `folder` lazily.
 */
export function resolvePageArchive(
  root: string,
  producer: IPageArchiveProducer,
  version: string,
  hash: string,
  sdkIdentity: string,
): IPageArchiveAddress {
  const folder: string = path.join(
    readProductionLayout(root).cache(producer.folder[0]),
    ...producer.folder.slice(1),
    version,
  );
  const address: string = producer.address(`sha256:${hash}`, sdkIdentity);
  return { folder, file: path.join(folder, address.slice("sha256:".length)) };
}
