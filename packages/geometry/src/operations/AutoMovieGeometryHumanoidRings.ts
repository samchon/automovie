import type { IAutoMovieResolveHumanoidRingModules } from "@automovie/interface";

import { resolveHumanoidRingModules } from "../internal/humanoid-ring-modules/resolveHumanoidRingModules";

/** Rest sections shared by the polygon drawing, contact solids and surface sites. */
export namespace AutoMovieGeometryHumanoidRings {
  /**
   * Build rigid modules in the Human frame, in metres with +X forward, +Y up
   * and +Z left. A jaw tip may pitch the lower head ring. A measured heel and
   * hallux tip orient the foot and toe rings.
   *
   * With no selection, supply a complete parent-first bind. Modules follow
   * drawing order, then joint order for the remaining segments. The wrist
   * joins the hand and forearm at their smaller radius unless measured.
   *
   * Select a left or right hand by bone name to return only its palm. Supply
   * the wrist radius and the centres and radii of the hand and the proximal
   * index, middle, ring and little fingers. Selecting a distal finger or thumb
   * requires only that bone's centre, radius and tip.
   * Select a distal hallux with the same inputs and its foot's measured
   * heel. The heel-to-tip direction sets the horizontal section axis.
   *
   * Select `head` with head and neck. Supply crown and jaw tips to retain
   * the drawing's vault and pitched jaw.
   * Select `chest` with the chest, neck, head and both upper arms. Supply
   * measured chest breadth and depth in metres. The section lies at the
   * chest pivot height unless a separate height was measured.
   * Select `hips` with measured hip and spine sections and both upper legs.
   * Select an upper leg with its lower leg as the child at the knee.
   * Select a lower leg with its upper leg parent and foot child.
   * Select a foot to return the subtalar and midfoot bands in order. Supply
   * the ankle, heel and ball surveys, both bands' pivots and radii, all five
   * toe roots with radii and the endpoint of the distal hallux.
   *
   * @throws Error for an unsupported selection, missing required bone or
   *   measurement, or a degenerate section frame.
   */
  export function resolve(
    bones: readonly IAutoMovieResolveHumanoidRingModules.IBone[],
    selected?: string,
  ): IAutoMovieResolveHumanoidRingModules.IModule[] {
    return resolveHumanoidRingModules(bones, selected);
  }
}
