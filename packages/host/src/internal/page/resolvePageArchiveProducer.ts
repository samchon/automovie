import { hashText } from "../file/hashText";
import { HUMAN_SKIN_PRODUCER } from "./HUMAN_SKIN_PRODUCER";
import type { IPageArchiveProducer } from "./IPageArchiveProducer";

/**
 * The record of a named producer.
 *
 * Any well-formed name is a producer: its entries export `prepareArchive` and
 * its archives name it in their metadata. So a new kind of archive needs no
 * change here.
 *
 * @returns The record, or null for a malformed name.
 */
export function resolvePageArchiveProducer(
  name: string,
): IPageArchiveProducer | null {
  if (name === HUMAN_SKIN_PRODUCER.name) return HUMAN_SKIN_PRODUCER;
  if (name.length > 64 || !/^[a-z][a-z\d]*(?:-[a-z\d]+)*$/u.test(name))
    return null;
  return {
    name,
    prepares: "prepareArchive",
    signed: true,
    fields: [],
    folder: ["archive", name],
    address: (identity: string, sdkIdentity: string): string =>
      `sha256:${hashText(JSON.stringify([name, identity, sdkIdentity]))}`,
  };
}
