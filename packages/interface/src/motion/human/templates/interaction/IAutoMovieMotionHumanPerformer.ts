import type { IAutoMovieVector3 } from "../../../../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieProficiency } from "../../../profile/IAutoMovieProficiency";
import type { AutoMovieMotionHumanActionKey } from "../../action/AutoMovieMotionHumanActionKey";
import type { IAutoMovieMotionHumanDominance } from "../../authoring/IAutoMovieMotionHumanDominance";
import type { IAutoMovieMotionHumanBody } from "../../body/IAutoMovieMotionHumanBody";
import type { IAutoMovieMotionHumanAttribute } from "../../law/IAutoMovieMotionHumanAttribute";
import type { IAutoMovieMotionHumanStyle } from "../../performance/IAutoMovieMotionHumanStyle";
import type { AutoMovieMotionHumanReadyStance } from "./AutoMovieMotionHumanReadyStance";

/**
 * One person in a performance: whose body, where and facing which way they
 * stand before their first action, and how skilled they are.
 *
 * `at` is the floor point under the body at rest, world metres; `yaw` turns the
 * body about +Y in degrees (0 faces +Z). The proficiency drives timing, path,
 * balance and outcome variation. The performance seed and subject id key
 * trial-to-trial draws. An authored `style.seed` also gives the performer's
 * persistent traits a key that survives a change of shot, subject id or take.
 *
 * @todo Waits for the engine to play constraints between frames of any bodies.
 *   Then a declaration written with those general types replaces this template.
 */
export interface IAutoMovieMotionHumanPerformer {
  /** Subject id, unique in the performance. */
  subject: string;

  /** The body. */
  body: IAutoMovieMotionHumanBody;

  /**
   * Starting floor point, world metres. `guard` and `step` place the feet on
   * the floor at y = 0 and do not read this point's `y`: a performer on a
   * raised floor, such as a ring canvas at y = 1, is stepped down to y = 0 by
   * them.
   */
  at: IAutoMovieVector3;

  /** Starting heading about +Y, degrees. */
  yaw: number;

  /**
   * Optional starting standing stance before the performer's first action
   * ({@link AutoMovieMotionHumanReadyStance}). Defaults to `"relaxed"` (upright
   * quiet stand); use `"athletic"` for sports/active staging or `"guarded"` for
   * combat/defensive scenes so the performer never opens in attention-pose.
   */
  ready?: AutoMovieMotionHumanReadyStance;

  /**
   * Skill, for every action the performer takes: what a level changes is on
   * {@link IAutoMovieProficiency}. A champion is `{ type: "level", level:
   * "elite" }`.
   */
  proficiency: IAutoMovieProficiency;

  /**
   * Skill for named action families, overriding `proficiency` for those actions
   * only. A row reads its own family's entry. Generic reaction
   * timing, layers, random streams and every other family keep `proficiency`.
   * None when absent.
   */
  skills?: Readonly<
    Partial<Record<AutoMovieMotionHumanActionKey, IAutoMovieProficiency>>
  >;

  /**
   * The character's persistent movement style and trait seed
   * ({@link IAutoMovieMotionHumanStyle}). Reuse the profile in each shot to keep
   * the character's preferences and trait draws as the take seed changes. Omit
   * it to use the action's defaults and take-seeded variation.
   */
  style?: IAutoMovieMotionHumanStyle;

  /**
   * The dominant hand and foot ({@link IAutoMovieMotionHumanDominance}), which
   * perform every action that names no side, hand, lead or stance of its own.
   * The hand is `right` when absent (about nine in ten people, Gilbert and
   * Wysocki 1992). The foot is the hand's side when absent: footedness agrees
   * with handedness in most people, right-handers far more than left-handers
   * (Porac and Coren 1981), so the hand's side is the likelier foot for both.
   * An explicit side on an action keeps precedence.
   */
  dominance?: Partial<IAutoMovieMotionHumanDominance>;

  /**
   * The person's group attributes, each in [0, 1], drawn by an ensemble or
   * given; an attribute absent reads as its neutral value, which the attribute effects
   * name. Laws and layers read them from their
   * context; none changes an outcome.
   */
  attributes?: Readonly<
    Partial<Record<IAutoMovieMotionHumanAttribute.Name, number>>
  >;
}
