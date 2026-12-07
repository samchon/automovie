import type {
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * A body braced on a rigid frame by both hands and both feet (a fixed ladder,
 * monkey bars, a climbing wall's big holds), planned in closed form: the
 * private solver behind `AutoMovieMotionHumanBase.hang` with `braced`.
 *
 * Every stance holds each hand on a grip point and each foot on a foothold
 * (a rung's crown, or the floor it still stands on). Between two stances only
 * the limbs whose holds change move: a foot on its ball-to-ball arc
 * (`prepareHumanLegArc`), a hand on a straight path, each
 * drawn back off the frame along its normal by the defaults key
 * `hang.clearance` at mid-move (`sin(pi u)`), on minimum-jerk progress (Flash
 * and Hogan 1985). The root stays `hang.back` leg lengths behind the frame's
 * grip plane, square to it, and
 * rises with the feet' mean ankle height; it is lowered wherever a planted
 * leg could not reach its foot with the knee `HUMAN_POSTURE_KNEE` bent.
 * Over the first stance's move the root and the heading come from the entry
 * to that place, and the hands from where they hung. Each limb's goal is
 * fitted by the posture's own two-bone closed form, so a key costs no
 * multi-contact search (the ladder law's method before the hang base).
 */

/**
 * One hold of a braced stance.
 */
export interface IHangBracedHold {
  /**
   * The contact point, world metres: a grip's point on its bar, or a foot's
   * ball on its foothold.
   */
  point: IAutoMovieVector3;

  /**
   * The frame's outward unit normal at the hold, toward the body.
   */
  normal: IAutoMovieVector3;

  /**
   * The bar's unit axis at a hand hold.
   */
  along: IAutoMovieVector3;

  /**
   * Whether a foot stands on the floor it entered on (its entry placement).
   */
  floor: boolean;

  kind: "grip" | "bear";

  step: boolean;

  /**
   * The support the contact window names.
   */
  support: IAutoMovieMotionHumanContactWindow["support"];
}
