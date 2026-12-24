/** A written tangent frame, or why the surface has none. */
export type IGltfTangents =
  | { readonly accessor: number; readonly values: Float32Array }
  | { readonly accessor: null; readonly reason: string };
