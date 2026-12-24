import type { AutoMovieVector3Tuple } from "@automovie/interface";

/** The joints of one foot, about the point of the floor below its ankle. */
export namespace IHumanFootBones {
  /** One side's centres, reflected for the side. */
  export interface IBones {
    /** Ankle centre, at the lateral malleolus height. */
    ankle: AutoMovieVector3Tuple;

    /**
     * Transverse tarsal joint centre, between the hindfoot and the midfoot, on
     * the line from the ankle to the ball.
     */
    transverse: AutoMovieVector3Tuple;

    /** Mean of the metatarsal heads. */
    ball: AutoMovieVector3Tuple;

    /**
     * Each toe's joints from its metatarsal head to its tip, hallux first: the
     * hallux's MTP, IP and tip, a lesser toe's MTP, PIP, DIP and tip.
     */
    toes: AutoMovieVector3Tuple[][];
  }
}
