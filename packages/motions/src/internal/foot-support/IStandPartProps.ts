import type { AutoMovieHumanSide } from "@automovie/interface";

/**
 * A quiet stance over a motion.
 */
export interface IStandPartProps {
  /**
   * The motion's length, seconds.
   */
  end: number;

  /**
   * The side whose frame the side-to-side sway is signed in; right when absent.
   */
  side?: AutoMovieHumanSide;

  /**
   * The sway's RMS, metres; scaled by skill when absent.
   */
  sway?: number;

  /**
   * The prop stood on; the one both entry feet stand on when absent.
   */
  on?: string;
}
