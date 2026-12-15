import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdSnapshot } from "../../physics/solver/AutoMovieCoreXpbdSnapshot";
import { readXpbdWorldSnapshotState } from "../xpbd-snapshot/readXpbdWorldSnapshotState";
import { reviveXpbdSnapshotJsonValue } from "../xpbd-snapshot/reviveXpbdSnapshotJsonValue";
import type { IXpbdWorldBinding } from "./IXpbdWorldBinding";

/** Rebuild a world from the recorded state and gravity. */
export function restoreXpbdWorldSnapshotBytes<World extends IXpbdWorldBinding>(
  bytes: Uint8Array,
  create: (gravity: IAutoMovieVector3) => World,
): World {
  const state: AutoMovieCoreXpbdSnapshot.IState = JSON.parse(
    new TextDecoder().decode(bytes),
    reviveXpbdSnapshotJsonValue,
  );
  const world: World = create(state.gravity);
  readXpbdWorldSnapshotState(state, world);
  return world;
}
