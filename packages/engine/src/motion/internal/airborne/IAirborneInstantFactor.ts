import type { physicalInertiaFactor } from "../../../physics/internal/physicalInertiaFactor";

/*
 * The tensor factor an issued airborne instant was made with.
 */
export interface IAirborneInstantFactor {
  /*
   * Made with the instant; null after a refused SPD admission, undefined once
   * released.
   */
  factor: physicalInertiaFactor.IPrepared | null | undefined;
}
