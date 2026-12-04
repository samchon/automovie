import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdSnapshot } from "../../physics/AutoMovieEngineXpbdSnapshot";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { readXpbdWorldSnapshotState } from "../xpbd-snapshot/readXpbdWorldSnapshotState";
import { reviveXpbdSnapshotJsonValue } from "../xpbd-snapshot/reviveXpbdSnapshotJsonValue";

/** Rebuild a world from the recorded state and gravity. */
export function restoreXpbdWorldSnapshotBytes(
  bytes: Uint8Array,
  create: (gravity: IAutoMovieVector3) => AutoMovieEngineXpbdWorld,
): AutoMovieEngineXpbdWorld {
  const state: AutoMovieEngineXpbdSnapshot.IState = JSON.parse(
    new TextDecoder().decode(bytes),
    reviveXpbdSnapshotJsonValue,
  );
  const world: AutoMovieEngineXpbdWorld = create(state.gravity);
  readXpbdWorldSnapshotState(state, world);
  return world;
}
