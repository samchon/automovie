/** glTF sampler values in WebGL enum space. */
export interface IGltfSampler {
  /** U addressing mode. */
  readonly wrapS: 33071 | 33648 | 10497;
  /** V addressing mode. */
  readonly wrapT: 33071 | 33648 | 10497;
  /** Minification filter including any mip interpolation. */
  readonly minFilter: 9728 | 9729 | 9986 | 9987;
  /** Magnification filter. */
  readonly magFilter: 9728 | 9729;
}
