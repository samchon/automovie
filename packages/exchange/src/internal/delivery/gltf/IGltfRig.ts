import type { IGltfJoint } from "./IGltfJoint";

/** A placement's joint and rigid-part addresses. */
export interface IGltfRig {
  /** What precedes the name of everything below this placement. */
  readonly scope: string;
  /** The joint node of each link of the rig, by the name of the link. */
  readonly links: Map<string, IGltfJoint>;
  /** Rigid joint nodes retained even for omitted geometry. */
  readonly parts: Map<string, number>;
}
