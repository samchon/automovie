/** A non-node channel addressed by an absolute JSON pointer. */
export interface IGltfPointerTarget {
  /** Extension target discriminator. */
  readonly path: "pointer";
  /** Final property addressed by this sampler. */
  readonly extensions: Record<"KHR_animation_pointer", Record<"pointer", string>>;
}
