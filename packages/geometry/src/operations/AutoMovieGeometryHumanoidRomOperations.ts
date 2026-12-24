import { ANKLE_DORSIFLEXION as internalANKLE_DORSIFLEXION } from "../internal/humanoid-rom/ANKLE_DORSIFLEXION";
import { DEFAULT_HUMANOID_FOLLOWS as internalDEFAULT_HUMANOID_FOLLOWS } from "../internal/humanoid-rom/DEFAULT_HUMANOID_FOLLOWS";
import { DEFAULT_HUMANOID_ROM as internalDEFAULT_HUMANOID_ROM } from "../internal/humanoid-rom/DEFAULT_HUMANOID_ROM";
import { DEFAULT_HUMANOID_SUM_LIMITS as internalDEFAULT_HUMANOID_SUM_LIMITS } from "../internal/humanoid-rom/DEFAULT_HUMANOID_SUM_LIMITS";
import { DEFAULT_HUMANOID_TURNS as internalDEFAULT_HUMANOID_TURNS } from "../internal/humanoid-rom/DEFAULT_HUMANOID_TURNS";
import { HUMANOID_REST_FRAMES as internalHUMANOID_REST_FRAMES } from "../internal/humanoid-rom/HUMANOID_REST_FRAMES";
import { stateHumanoid as internalStateHumanoid } from "../internal/humanoid-rom/stateHumanoid";

/** Shared humanoid rom operations. */
export namespace AutoMovieGeometryHumanoidRomOperations {
  export const ANKLE_DORSIFLEXION = internalANKLE_DORSIFLEXION;
  export const DEFAULT_HUMANOID_FOLLOWS = internalDEFAULT_HUMANOID_FOLLOWS;
  export const DEFAULT_HUMANOID_ROM = internalDEFAULT_HUMANOID_ROM;
  export const DEFAULT_HUMANOID_SUM_LIMITS = internalDEFAULT_HUMANOID_SUM_LIMITS;
  export const DEFAULT_HUMANOID_TURNS = internalDEFAULT_HUMANOID_TURNS;
  export const HUMANOID_REST_FRAMES = internalHUMANOID_REST_FRAMES;
  export const stateHumanoid = internalStateHumanoid;
}
