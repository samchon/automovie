import * as path from "node:path";

import { hashText } from "../file/hashText";
import { readProductionLayout } from "../production/layout/readProductionLayout";
import { type IPageArchiveAddress } from "./IPageArchiveAddress";

/**
 * Locate one content-addressed archive in a production.
 *
 * The file is `archive/<producer>/<name>` in the layout's cache. Its name is the digest
 * of the producer, the identity and the SDK, so the content of the input and of the
 * program decides alone which archive is read, and no version stands beside them. The
 * caller validates the producer and the hash against the route grammar. Writers create
 * `folder` lazily.
 */
export function resolvePageArchive(
  root: string,
  producer: string,
  hash: string,
  sdkIdentity: string,
): IPageArchiveAddress {
  const folder: string = path.join(
    readProductionLayout(root).cache("archive"),
    producer,
  );
  const name: string = hashText(
    JSON.stringify([producer, `sha256:${hash}`, sdkIdentity]),
  );
  return { folder, file: path.join(folder, name) };
}
