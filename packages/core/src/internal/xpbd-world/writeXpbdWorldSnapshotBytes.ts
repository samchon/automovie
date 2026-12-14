import { replaceXpbdSnapshotJsonValue } from "../xpbd-snapshot/replaceXpbdSnapshotJsonValue";
import { writeXpbdWorldSnapshotState } from "../xpbd-snapshot/writeXpbdWorldSnapshotState";
import type { IXpbdWorldBinding } from "./IXpbdWorldBinding";

/** Encode the world as an owned UTF-8 snapshot. */
export function writeXpbdWorldSnapshotBytes(
  world: IXpbdWorldBinding,
): Uint8Array {
  return new TextEncoder().encode(
    JSON.stringify(
      writeXpbdWorldSnapshotState(world),
      replaceXpbdSnapshotJsonValue,
    ),
  );
}
