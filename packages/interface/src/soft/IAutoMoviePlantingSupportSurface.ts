/** Support patch assigned to a logical space. */
export interface IAutoMoviePlantingSupportSurface {
  /** Discriminator. */
  kind: "surface";

  /** Support-patch id inside the owning environment. */
  surface: string;
}
