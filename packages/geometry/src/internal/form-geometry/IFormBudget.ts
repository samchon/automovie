// Bounds supplied by the requesting service, in emitted vertices and indices.
// A convex cell spends one vertex per corner, including shared corners.
export interface IFormBudget {
  readonly vertices: number;
  readonly indices: number;
}
