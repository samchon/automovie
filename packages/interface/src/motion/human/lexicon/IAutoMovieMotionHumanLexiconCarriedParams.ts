import type { IAutoMovieMotionHumanSpacecraftGlide } from "../templates/carrier/IAutoMovieMotionHumanSpacecraftGlide";
import type { IAutoMovieMotionHumanCarried } from "../templates/interaction/IAutoMovieMotionHumanCarried";

/**
 * Open parameters of the carried lexicon family, keyed by each runtime export
 * name.
 *
 * @todo Waits for the engine to play joint values and contacts on the declared
 *   joints of any limb. Then an identifier of a declaration replaces this word.
 */
export interface IAutoMovieMotionHumanLexiconCarriedParams {
  /** Be carried by another person. */
  carried: IAutoMovieMotionHumanCarried.IParams;

  /**
   * Be carried in a named carry: the body takes the carry's key and rests on
   * its carrier by every contact the carry's solve gives it, each with its load
   * share: its resting region on the carrier's region, its held regions in the
   * carrier's palms, its clinging hands on the carrier's regions
   * (`AutoMovieMotionHumanBearing.couple`). The carrier performs `bearing` with
   * the same parameters. Over the first `lift` seconds the body is lifted from
   * where it stands onto the carrier, rising before it crosses; over the last
   * `setDown` seconds it is set down on its feet below where it rode. A second
   * helper named by `with` takes the other side of a carry that has one, and
   * the body rests on both. Refused: no carrier, or the person named as their
   * own (`partner`); a second helper on a carry with no other side (`with`); a
   * lift and set-down that leave nothing to hold (`lift`); a borne mass no lean
   * of the carrier balances (`extra`).
   *
   * The coupling is solved once per cast and key, whichever role plans first,
   * and over the hold the key posture rides the carrier's displayed bone its
   * resting region lies on, read live at every second. The posture is rigid in
   * the carry (no sag, no sway) and its angles are provisional.
   */
  borne: IAutoMovieMotionHumanCarried.IBorne;

  /**
   * Hold a person in a named carry: the carrier's hands reach the carry's holds
   * on the person named by `of` over the lift, hold them, and let go over the
   * set-down, with the same parameters as that person's `borne`. Each palm lies
   * on its held region in the frame of the carrier's bone the borne body rides,
   * so the hands follow the body without reading it. Performed over the
   * carrier's own action, it claims only the arms that hold and keeps that
   * action's trunk; performed alone, a lone carrier also takes the carry's
   * stance and tips about its feet by the pair's balance. With two helpers each
   * names the other by `beside`, the one whose carry is the other side's being
   * the second. Refused: no person carried named (`of`), and as `borne`
   * refuses.
   */
  bearing: IAutoMovieMotionHumanCarried.IBearing;

  /** Glide in a staged spacecraft interior. */
  spacecraftGlide: IAutoMovieMotionHumanSpacecraftGlide;
}
