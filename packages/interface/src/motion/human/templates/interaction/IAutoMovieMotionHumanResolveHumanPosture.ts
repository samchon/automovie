import type { IAutoMovieMotionError } from "../../../../errors/IAutoMovieMotionError";
import type { IAutoMovieResult } from "../../../../errors/IAutoMovieResult";
import type { IAutoMoviePose } from "../../../../pose/IAutoMoviePose";
import type { IAutoMovieSwivelNear } from "../../../../pose/IAutoMovieSwivelNear";
import type { IAutoMovieSwivelSeed } from "../../../../pose/IAutoMovieSwivelSeed";
import type { IAutoMovieSeededChainFit } from "../../../chain/IAutoMovieSeededChainFit";
import type { AutoMovieHumanLimb } from "../../body/AutoMovieHumanLimb";

/**
 * Companion helpers of the human posture resolution.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanResolveHumanPosture {
  /** Each limb's nearby fit to continue (`IAutoMovieSwivelNear`). */
  export type INear = Readonly<
    Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelNear>>
  >;

  /**
   * A resolved pose with the seed each limb's fit was chosen at; null where a
   * limb's fit has none.
   */
  export interface ISeeded {
    /** Findings from fitting the limbs, including refusals with a usable pose. */
    admission?: IAutoMovieResult<null, IAutoMovieMotionError>;

    /** The canonical pose. */
    pose: IAutoMoviePose;

    /** Each fitted limb's seed. */
    seeds: Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed | null>>;

    /**
     * Each fitted limb's fit value (`IAutoMovieSeededChainFit.value`), where
     * its fit reports one.
     */
    values: Partial<
      Record<AutoMovieHumanLimb, IAutoMovieSeededChainFit["value"]>
    >;
  }
}
