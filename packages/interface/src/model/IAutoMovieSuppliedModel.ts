import type { IAutoMovieCompilerNode } from "../compiler";
import type { IAutoMovieVehicle } from "../entity";
import type { IAutoMovieSuppliedAsset } from "./IAutoMovieSuppliedAsset";
import type { IAutoMovieSuppliedRig } from "./IAutoMovieSuppliedRig";

/**
 * Supply decoded data without model construction or file access.
 *
 * Rig-only sources support motion, sites and physical reads where the
 * required links, bodies and measurements exist. Refuse any request that
 * needs missing geometry, including display, skin or mesh export. Keep
 * independent pose and trajectory requests available after such a refusal.
 */
export interface IAutoMovieSuppliedModel extends IAutoMovieCompilerNode {
  readonly type: "supplied-model";
  readonly source: IAutoMovieSuppliedAsset | IAutoMovieSuppliedRig;

  /**
   * Measured running gear for the same rig.
   *
   * Check the named links and joints against the source. A law that needs
   * an absent or incompatible sheet refuses before planning the motion.
   */
  readonly runningGear?: IAutoMovieVehicle | IAutoMovieVehicle.ITowed;
}

export namespace IAutoMovieSuppliedModel {
  /** A decoded geometry source that can be inspected before compilation. */
  export interface IGeometry extends IAutoMovieSuppliedModel {
    readonly source: IAutoMovieSuppliedAsset;
  }
}
