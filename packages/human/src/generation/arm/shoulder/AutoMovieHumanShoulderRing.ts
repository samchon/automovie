import type { IAutoMovieHumanShoulderRing } from "@automovie/interface";

import { humanShoulderRingPrepareControls } from "../../../internal/arm/shoulder-ring/humanShoulderRingPrepareControls";
import { humanShoulderRingWall } from "../../../internal/arm/shoulder-ring/humanShoulderRingWall";

/**
 * One section of the shoulders' chain `upper`, from the axilla to the neck's
 * bottom ring, at a height.
 *
 * Three runs. From the shoulder point up to the neck the ring is the
 * trunk's own ring whose half width is the trapezius line's, so the neck's
 * flare is copied and nothing else changes. Below the shoulder point the arm
 * is a lobe on the torso: the ring is the trunk's with the arm's arc between
 * the two axillary guides, the torso's own width kept in the other sectors.
 * At the vault the arc stands on the torso's own axillary folds, so the ring
 * is the torso's outside the arc and the trunk's top ring agrees with it
 * there; the folds move to the ellipse's crossings as the arm merges with the
 * shoulder (the glenohumeral centre's height).
 */
export namespace AutoMovieHumanShoulderRing {
  /**
   * The ring of the girdle and the thoracic wall alone at a height, the arm's
   * arc left out: the torso continued above the vault. The trunk's chain reads
   * it above its top layer for its station rule only, so the trunk's top
   * layer carries the derivatives of the torso running on into the shoulders
   * and agrees with the shoulders' chain wherever the arm's arc is absent.
   *
   * @param input What the ring reads.
   * @param y Height, mm.
   * @returns The 256-control section.
   */
  export function wall(
    input: IAutoMovieHumanShoulderRing.IInput,
    y: number,
  ): number[] {
    return humanShoulderRingWall(input, y);
  }

  /**
   * The ring's controls at a height, from the axilla vault up: at the vault
   * the arm's arc leaves the torso at the full crease.
   *
   * @param input What the ring reads.
   * @returns The 256-control section at a height in millimetres.
   */
  export function prepareControls(
    input: IAutoMovieHumanShoulderRing.IInput,
  ): (y: number) => number[] {
    return humanShoulderRingPrepareControls(input);
  }
}
