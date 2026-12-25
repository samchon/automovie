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
  /** The punctual light that this node carries, or whether what hangs from it is drawn. */
  readonly extensions?: {
    readonly KHR_lights_punctual?: Readonly<Record<"light", number>>;
    readonly KHR_node_visibility?: Readonly<Record<"visible", boolean>>;
  };
}
