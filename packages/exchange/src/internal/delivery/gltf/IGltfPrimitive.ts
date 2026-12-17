/** One triangle draw in a glTF mesh. */
export interface IGltfPrimitive {
  /** Vertex attribute semantics and accessor indices. */
  readonly attributes: Record<string, number>;
  /** Triangle indices, omitted for consecutive triples. */
  readonly indices?: number;
  /** Index in the ordered material table. */
  readonly material: number;
  /** Relative position and normal accessors in stable source order. */
  readonly targets?: readonly Record<string, number>[];
}
