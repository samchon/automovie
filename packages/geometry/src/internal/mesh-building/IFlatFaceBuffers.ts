/** Growing vertex and index buffers of a mesh made of flat faces. */
export interface IFlatFaceBuffers {
  /** XYZ corners in metres. */
  readonly positions: number[];

  /** Unit XYZ normals, one per corner. */
  readonly normals: number[];

  /** Texture coordinates in metres on the face, two per corner. */
  readonly uvs: number[];

  /** Triangle corners. */
  readonly indices: number[];
}
