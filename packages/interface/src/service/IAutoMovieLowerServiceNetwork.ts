import type { IAutoMovieBuiltEnvironment } from "../architecture/IAutoMovieBuiltEnvironment";
import type { IAutoMovieStageSetPiece } from "../authoring/IAutoMovieStageSetPiece";
import type { IAutoMovieConstraintError } from "../errors/IAutoMovieConstraintError";
import type { IAutoMovieGeometryError } from "../errors/IAutoMovieGeometryError";
import type { IAutoMovieResult } from "../errors/IAutoMovieResult";
import type { IAutoMovieModel } from "../model/IAutoMovieModel";
import type { IAutoMovieServiceNetwork } from "./IAutoMovieServiceNetwork";

/**
 * Service graph, served building and polygon resolution for generated run
 * geometry.
 */
export namespace IAutoMovieLowerServiceNetwork {
  /**
   * The staged runs, and beside them what is wrong in the network. A run that
   * cannot be drawn is missing among them, and the finding names it.
   */
  export type IResult = IAutoMovieResult<
    IRuns,
    IAutoMovieConstraintError | IAutoMovieGeometryError,
    IRuns
  >;

  /** The runs as models and their places. */
  export interface IRuns {
    /** One model for each drawn run. */
    models: readonly IAutoMovieModel[];

    /** Where each stands, under the id of its model. */
    set: readonly IAutoMovieStageSetPiece[];
  }

  /**
   * Service graph, served building and polygon resolution for generated run
   * geometry.
   *
   * A run is authored as a centre line and a radius or an outline, which is the
   * description a clash and a sleeve are measured against; drawing it is the
   * deterministic derivation of that description and nothing more. The section
   * runs along the authored line with one mitred ring per route point and both
   * ends capped, and that is the whole of it: no fitting library, no elbow
   * catalogue, no per-discipline appearance. A production that wants a modelled valve body authors that prop
   * and places it on the node, exactly as it would author any other asset.
   *
   * The geometry is baked in world coordinates, matching how a connector's
   * route and a support surface are already authored, so the staged piece
   * carries no rotation and no scale of its own and a run cannot drift from the
   * line the validator measured.
   *
   * An invalid network is drawn too. A dangling port, a clash or a missing drain
   * takes no part in the shape of a run, so the runs stand in the picture and
   * the findings beside them say why the installation does not work.
   */
  export interface IProps {
    /**
     * Borrowed service graph, which validateServiceNetwork and validateWetZones
     * check beside the drawing.
     */
    network: IAutoMovieServiceNetwork;

    /**
     * Borrowed served building used by both validation gates; its id must match
     * network.environment.
     */
    environment: IAutoMovieBuiltEnvironment;

    /**
     * Straight sides of a round run, a safe integer of at least 3. When absent,
     * each run has as many as its radius needs for the film. A count that cannot
     * be drawn is told, and that number is taken.
     *
     * @minimum 3
     * @type int64
     * @maximum 9007199254740991
     */
    sides?: number;
  }
}
