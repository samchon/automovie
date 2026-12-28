import * as path from "node:path";

import { hashText } from "../file/hashText";
import { type IPageArchiveAddress } from "./IPageArchiveAddress";

/**
 * Locate one content-addressed archive in a production's store.
 *
 * The file is `<store>/<producer>/<name>`. Its name is the digest
 * of the producer, the input's identity and the program that makes the archive, so
 * content alone decides which archive is read, and no version stands beside them. The
 * caller validates the producer and the hash against the route grammar. Writers create
 * `folder` lazily.
 *
 * @param store The `archive` folder of the layout's cache, which a server reads once.
 * @param program The identity of the bundled preparation program, or of the SDK for an
 *   archive whose program the host does not know.
 */
export function resolvePageArchive(
  store: string,
  producer: string,
  hash: string,
  program: string,
): IPageArchiveAddress {
  const folder: string = path.join(store, producer);
  const name: string = hashText(
    JSON.stringify([producer, `sha256:${hash}`, program]),
  );
  return { folder, file: path.join(folder, name) };
}
