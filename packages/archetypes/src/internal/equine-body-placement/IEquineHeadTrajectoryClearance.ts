/** A head trajectory's least clearance and where it is least. */
export interface IEquineHeadTrajectoryClearance {
  /** Metres; negative where the trajectory passes into a bar. */
  gap: number;

  /** The bar, the moving bar and the share. */
  where: string;
}
