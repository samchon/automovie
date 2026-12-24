import type { IAutoMovieVector3 } from "../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieResolvedBones } from "../../pose/IAutoMovieResolvedBones";
import type { IAutoMovieTimedGround } from "../trajectory/IAutoMovieTimedGround";
import type { IAutoMovieFootLeg } from "./IAutoMovieFootLeg";
import type { IAutoMovieFootPlant } from "./IAutoMovieFootPlant";

/**
 * Data and callback contracts shared by the PinStanceTargets operations.
 *
 * @todo Waits for the engine to solve a chain of any length between two ends to
 *   a required accuracy. Then that request and its remaining error replace this
 *   type.
 */
export namespace IAutoMoviePinStanceTargets {
  /**
   * Group each leg's stance mask into maximal inclusive runs and assign one
   * fixed model-frame contact per run. A run beginning at frame zero resumes an
   * authoritative opening target; otherwise its first foot supplies XZ and
   * sampled ground supplies Y. Parallel times/FK arrays are caller-admitted.
   */
  export type IProps = {
    /** Legs whose feet are planted. */
    legs: readonly IAutoMovieFootLeg[];

    /** Per-frame FK bone lookups. */
    resolved: ReadonlyArray<
      IAutoMovieResolvedBones
    >;

    /** Frame times, parallel to `resolved`. */
    times: readonly number[];

    /** Ground height at a plan position. */
    groundAt: (x: number, z: number) => number;

    /** Static terrain scoped on the local clock, when authored. */
    support?: IAutoMovieTimedGround;

    /** Contact tolerance above the ground counted as stance. */
    tolerance: number;

    /** Prior beat's authoritative opening pin per foot, in model space. */
    openingTargets?: readonly (IAutoMovieVector3 | undefined)[];
  };

  /**
   * Group each leg's stance mask into maximal inclusive runs and assign one
   * fixed model-frame contact per run. A run beginning at frame zero resumes an
   * authoritative opening target; otherwise its first foot supplies XZ and
   * sampled ground supplies Y. Parallel times/FK arrays are caller-admitted.
   */
  export type IResult = {
    /** Compact inclusive stance records, one per detected run. */
    plants: IAutoMovieFootPlant[];

    /** Parallel per-frame maps sharing each run's fixed contact target. */
    targets: Array<(IAutoMovieVector3 | undefined)[]>;
  };
}
