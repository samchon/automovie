/**
 * A stick umbrella's opening mechanism: the runner sliding up the shaft and the
 * ribs it raises through their stretchers.
 */
export namespace AutoMovieArchetypeUmbrellaRunner {
  /** Estimated count of ribs. */
  export const RIBS: number = 8;

  /** Estimated angle of the open ribs from hanging, degrees. */
  export const OPEN: number = 75;

  /** Estimated place where the stretcher joins the rib, as a share of its length. */
  export const STRETCHER_AT: number = 0.3;

  /** Estimated length of the stretcher as a share of the rib's. */
  export const STRETCHER: number = 0.35;

  /** A rib's hinge id, `rib0` to `rib7` for eight ribs. */
  export type Rib = `rib${number}`;

  /** The affordance ids this mechanism adds to an umbrella. */
  export type Affordance = "runner" | Rib;
}
