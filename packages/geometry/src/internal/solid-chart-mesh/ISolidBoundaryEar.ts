/** An ear candidate as queued; a later generation of its vertex replaces it. */
export interface ISolidBoundaryEar {
  vertex: number;
  arc: number;
  generation: number;
}
