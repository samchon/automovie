import { AutoMovieGeometryRefusalOperations } from "@automovie/geometry";
import type { IAutoMovieStagingResult } from "@automovie/interface";

/** Tell what a solve of a pose will cost before it runs. */
export namespace AutoMovieKinematicsPosePrice {
  /** The sizes of a solve. */
  export interface IProps {
    /** Number of freedoms that may move. */
    readonly freedoms: number;

    /** Number of rows that the statements give. */
    readonly rows: number;

    /** Number of ranks among them. */
    readonly ranks: number;

    /** Number of links above the frames that are read. */
    readonly links: number;
  }

  /**
   * Count the operations of one round of a pose solve from its sizes.
   *
   * It is a whole number that reads no clock, so two machines choose alike. The
   * ranks share the freedoms among them, so their number hardly counts. It is
   * no promise about seconds. More of any size never costs less. It has no
   * refusal.
   */
  export function price(props: IProps): IAutoMovieStagingResult<number> {
    // @todo Count the steps of the solve as it is written, from its own code. The
    // choice between a small and a large set of unknowns compares these numbers.
    return AutoMovieGeometryRefusalOperations.unwritten("AutoMovieKinematicsPosePrice.price", props);
  }
}
