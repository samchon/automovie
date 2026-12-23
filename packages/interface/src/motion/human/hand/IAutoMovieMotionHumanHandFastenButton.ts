import type { IAutoMovieMotionFrameTargetSite } from "../../frame/IAutoMovieMotionFrameTargetSite";

/**
 * A button passed through its opening or out of it.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
export interface IAutoMovieMotionHumanHandFastenButton {
  /** The variant's tag. */
  type: "button";

  /** The button's face. */
  button: IAutoMovieMotionFrameTargetSite;

  /**
   * The stationary opening on the same prop. Use a `circular-aperture` with
   * +Y toward the hand for a sphere, or a material-owned `aperture` with +Z
   * toward the hand for a flat button.
   */
  opening: IAutoMovieMotionFrameTargetSite;

  /**
   * The index face of a flat button. It and `button` name
   * opposite broad faces of the same rigid box. Omit for a sphere,
   * whose opposite contact is derived from its centre and radius.
   */
  opposite?: IAutoMovieMotionFrameTargetSite;

  /** Turn a flat button through its aperture as the slider translates it. */
  turn?: IAutoMovieMotionHumanHandFastenButton.ITurn;
}

/** The hinge turn of a fastening. */
export namespace IAutoMovieMotionHumanHandFastenButton {
  /** Independent hinge endpoints, in degrees, synchronized with slider travel. */
  export interface ITurn {
    /** The hinge owning the box and both faces, carried by the slider. */
    hinge: string;

    /** The target angle at the slider's lower, open stop. */
    open: number;

    /** The target angle at the slider's upper, closed stop. */
    closed: number;
  }
}
