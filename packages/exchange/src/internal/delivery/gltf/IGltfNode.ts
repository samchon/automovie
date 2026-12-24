/** A glTF local frame. Mesh indices may be shared across placements. */
export interface IGltfNode {
  /** Name of the source, absent if the request keeps names out of the file. */
  readonly name?: string;
  /** Mesh payload, absent for transform-only nodes. */
  readonly mesh?: number;
  /** Skin index for an identity mesh root. */
  readonly skin?: number;
  /** Per-instance defaults in mesh target order. */
  weights?: readonly number[];
  /** Child node indices, absent for leaves. */
  children?: number[];
  /** Metre translation for an animatable joint. */
  translation?: readonly number[];
  /** Unit quaternion in xyzw order. */
  rotation?: readonly number[];
  /** Per-axis ratios for an animatable node. */
  scale?: readonly number[];
  /** Column-major local transform for a static node. */
  matrix?: readonly number[];
  /** Perspective camera index. */
  readonly camera?: number;
  /** A punctual light reference when this node carries one. */
  readonly extensions?: Record<"KHR_lights_punctual", Record<"light", number>>;
}
