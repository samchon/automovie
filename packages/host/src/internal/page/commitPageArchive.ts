import { verifyPageArchive } from "./verifyPageArchive";

/** Replace the accepted archive only after its entire successor verifies. */
export async function commitPageArchive(
  producer: string,
  read: () => AsyncIterable<Buffer>,
  size: number,
  reported: number,
  identity: string,
  replace: () => Promise<void>,
): Promise<void> {
  await verifyPageArchive(producer, read, size, reported, identity);
  await replace();
}
