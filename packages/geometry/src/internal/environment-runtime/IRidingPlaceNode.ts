import type { IAutoMovieRigidTransform } from "@automovie/interface";

/** One place node in a riding-place hierarchy (#8811). */
export interface IRidingPlaceNode {
  /** Stable qualified identifier of this place. */
  readonly id: string;
  /** Parent place identifier, or `null` when anchored directly in the world frame. */
  readonly parent: string | null;
  /** Moving part path inside `parent` that carries this place, or `null` when fixed to `parent`. */
  readonly part: readonly [string, ...string[]] | null;
  /** Public port name on `part`, or `null` when riding the part's root frame. */
  readonly port: string | null;
  /** Child-to-parent-port rigid offset at rest. */
  readonly restOffset: IAutoMovieRigidTransform;
}
