import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { replaceXpbdSnapshotJsonValue } from "../xpbd-snapshot/replaceXpbdSnapshotJsonValue";
import { writeXpbdWorldSnapshotState } from "../xpbd-snapshot/writeXpbdWorldSnapshotState";

/** Encode the world as an owned UTF-8 snapshot. */
export function writeXpbdWorldSnapshotBytes(
  world: AutoMovieEngineXpbdWorld,
): Uint8Array {
  return new TextEncoder().encode(
    JSON.stringify(
      writeXpbdWorldSnapshotState(world),
      replaceXpbdSnapshotJsonValue,
    ),
  );
}
