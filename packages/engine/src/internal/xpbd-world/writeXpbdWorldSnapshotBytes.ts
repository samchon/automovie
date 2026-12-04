import { AutoMovieEngineXpbdSnapshot } from "../../physics/AutoMovieEngineXpbdSnapshot";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";

/** Encode the world as an owned UTF-8 snapshot. */
export function writeXpbdWorldSnapshotBytes(
  world: AutoMovieEngineXpbdWorld,
): Uint8Array {
  return new TextEncoder().encode(
    JSON.stringify(
      AutoMovieEngineXpbdSnapshot.write(world),
      AutoMovieEngineXpbdSnapshot.replace,
    ),
  );
}
