import type { AutoMovieHumanSide } from "../../../../human/anatomy/AutoMovieHumanSide";

/**
 * Floor stretches entered on their actual supports.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export namespace IAutoMovieMotionHumanFloorStretch {
  /** Fold out of a long sit, leaving both legs extended. */
  export interface IFold {
    /** Pelvis pitch, lumbar flexion and thoracic flexion at the fold, degrees. */
    bend: readonly [pelvis: number, lumbar: number, thoracic: number];
    /** Seconds to enter, hold and release the stretch. */
    enter: number;
    hold: number;
    release: number;
  }

  /** Fold over one extended leg while the other knee opens to the side. */
  export interface IHurdler extends IFold {
    /** The leg that stays extended. */
    side: AutoMovieHumanSide;
    /**
     * Degrees the other thigh opens to its side, the knee toward the floor. The rest of that leg
     * follows from its sole on the inner thigh of the straight one.
     */
    open: number;
  }

  /** The stretched performer's supine contract-relax cycle. */
  export interface IPnf {
    /** The leg a partner supports at the calf. */
    side: AutoMovieHumanSide;
    /** First held hip angle and the deeper relaxed angle, degrees of flexion. */
    initial: number;
    relaxed: number;
    /** Seconds to raise the straight leg and allow the partner to take it. */
    raise: number;
    acquire: number;
    /** Seconds of isometric effort, assisted advance, hold and lower. */
    contract: number;
    deepen: number;
    hold: number;
    release: number;
  }
}
