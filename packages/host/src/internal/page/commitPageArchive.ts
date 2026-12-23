import type { IPageArchiveProducer } from "./IPageArchiveProducer";
import { verifyPageArchive } from "./verifyPageArchive";

/** Replace the accepted archive only after its entire successor verifies. */
export async function commitPageArchive(
  producer: IPageArchiveProducer,
  read: () => AsyncIterable<Buffer>,
  size: number,
  reported: number,
  key: string,
  replace: () => Promise<void>,
): Promise<void> {
  await verifyPageArchive(producer, read, size, reported, key);
  await replace();
}
