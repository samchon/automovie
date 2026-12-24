import * as path from "node:path";

import { hashText } from "../file/hashText";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import { type IPageArchiveAddress } from "./IPageArchiveAddress";

/**
 * Locate one content-addressed archive in a production.
 *
 * The store partitions the archives of a producer by preparation version
 * before identity, so a version change never collides with a previous archive:
 * `archive/<producer>/<version>/<hash>` in the layout's cache. The caller
 * validates the producer and both parts against the route grammar. The file is
 * named by the digest of the producer, the identity and the SDK. Writers create
 * `folder` lazily.
 */
export function resolvePageArchive(
  root: string,
  producer: string,
  version: string,
  hash: string,
  sdkIdentity: string,
): IPageArchiveAddress {
  const folder: string = path.join(
    readProductionLayout(root).cache("archive"),
    producer,
    version,
  );
  const name: string = hashText(
    JSON.stringify([producer, `sha256:${hash}`, sdkIdentity]),
  );
  return { folder, file: path.join(folder, name) };
}
