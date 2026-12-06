/**
 * An edge of the hull: its run, its first corner from the centre, and whether
 * the centre lies on its inside.
 */
export interface IHumanForceExchangeEdge {
  ex: number;
  ez: number;
  x: number;
  z: number;
  inside: boolean;
}
