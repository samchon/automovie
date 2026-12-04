import type { IAutoMovieVector3 } from "@automovie/interface";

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

/** Rebuild a world from the recorded state and gravity. */
export function restoreXpbdWorldSnapshotBytes(
  bytes: Uint8Array,
  create: (gravity: IAutoMovieVector3) => AutoMovieEngineXpbdWorld,
): AutoMovieEngineXpbdWorld {
  const state: AutoMovieEngineXpbdSnapshot.IState = JSON.parse(
    new TextDecoder().decode(bytes),
    AutoMovieEngineXpbdSnapshot.revive,
  );
  const world: AutoMovieEngineXpbdWorld = create(state.gravity);
  AutoMovieEngineXpbdSnapshot.read(state, world);
  return world;
}
