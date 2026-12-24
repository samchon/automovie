/** The first place where a ray meets a level. */
export interface IImplicitRayRoot {
  /** Millimetres along the ray. */
  at: number;

  /** True where the ray touches the level without a crossing binary64 resolves. */
  touching: boolean;
}
