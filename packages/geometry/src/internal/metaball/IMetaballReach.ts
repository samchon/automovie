/** Largest absolute coordinates of a mesh, which set the tolerances of its inspection. */
export interface IMetaballReach {
  /** Over all vertices, in metres. It sets the weld distance. */
  readonly points: number;
  /** A vertex that has it. */
  readonly point: number;
  /** Over the corners of faces, in metres. It sets the coordinate rounding of a crossing. */
  readonly faces: number;
  /** A face that has it. */
  readonly face: number;
}
