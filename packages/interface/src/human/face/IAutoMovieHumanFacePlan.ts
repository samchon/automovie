import type { AutoMovieHumanSexPair } from "../parameters/AutoMovieHumanSexPair";

/** Reference facial breadths and depths that plan a face. */
export namespace IAutoMovieHumanFacePlan {
  /**
   * 3D Facial Norms means, women then men, in mm: cranial base width, middle
   * facial depth and maximum facial width.
   */
  export type Norms = AutoMovieHumanSexPair<INorm>;

  /** One sex's facial norm means, millimetres. */
  export interface INorm {
    /** Bitragion straight-line breadth. */
    readonly tt: number;

    /** Tragion-to-subnasale distance. */
    readonly tsn: number;

    /** Bizygomatic face breadth. */
    readonly zy: number;
  }
}
