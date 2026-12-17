import type { IUnderwearCorrespondence } from "./IUnderwearCorrespondence";
import type { IUnderwearShell } from "./IUnderwearShell";

/** Neutral stretch garments and their reusable skin-fan bindings. */
export interface IUnderwearFit {
  /** Lower then upper garments, initially offset from the neutral skin. */
  readonly shells: IUnderwearShell[];

  /** Cut and stitched anchors for each prepared shell. */
  readonly correspondence: ReadonlyMap<IUnderwearShell, IUnderwearCorrespondence>;

  /**
   * Displace one garment's unoffset anchors by up to 2 mm in the current
   * pose, shortened where a triangle would otherwise turn over or the layer
   * would meet itself between facing skin walls, but never below 0.5 mm from
   * the skin planes its course can clear. Each anchor follows the complete
   * skin fans of its edge endpoints, and each update searches the whole layer
   * for contact. Prepare a new fit after changing topology, anchors or seam
   * correspondence.
   *
   * @param skin Current wearer XYZ triples in model metres and source order.
   * @param shell A shell from this fit. Replace its positions with current
   *   unoffset anchors interpolated from sources to partners by blends first.
   * @param scratch Optional reusable storage at least as long as the shell's
   *   position buffer. The operation overwrites the used prefix.
   * @throws Error for another shell, a different skin length, insufficient
   *   storage or nonfinite garment geometry.
   */
  readonly offset: (
    skin: ArrayLike<number>,
    shell: IUnderwearShell,
    scratch?: Float64Array,
  ) => void;
}
