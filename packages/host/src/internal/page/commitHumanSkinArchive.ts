import { verifyHumanSkinArchive } from "./verifyHumanSkinArchive";

/** Replace the accepted archive only after its entire successor verifies. */
export async function commitHumanSkinArchive(
  read: () => AsyncIterable<Buffer>,
  size: number,
  reported: number,
  key: string,
  replace: () => Promise<void>,
): Promise<void> {
  await verifyHumanSkinArchive(read, size, reported, key);
  await replace();
}
