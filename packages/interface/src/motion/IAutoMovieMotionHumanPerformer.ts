import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { AutoMovieMotionHumanActionKey } from "./AutoMovieMotionHumanActionKey";
import type { IAutoMovieMotionHumanAttribute } from "./IAutoMovieMotionHumanAttribute";
import type { IAutoMovieMotionHumanBody } from "./IAutoMovieMotionHumanBody";
import type { IAutoMovieMotionHumanStyle } from "./IAutoMovieMotionHumanStyle";
import type { IAutoMovieProficiency } from "./IAutoMovieProficiency";

/**
 * One person in a performance: whose body, where and facing which way they
 * stand before their first action, and how skilled they are.
 *
 * `at` is the floor point under the body at rest, world metres; `yaw` turns the
 * body about +Y in degrees (0 faces +Z). The proficiency drives timing, path,
 * balance and outcome variation. The performance seed and subject id key
 * trial-to-trial draws. An authored `style.seed` also gives the performer's
 * persistent traits a key that survives a change of shot, subject id or take.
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
   * Skill, for every action the performer takes: what a level changes is on
   * {@link IAutoMovieProficiency}. A champion is `{ type: "level", level:
   * "elite" }`.
   */
  proficiency: IAutoMovieProficiency;

  /**
   * Skill for named action families, overriding `proficiency` for those actions
   * only. A registered row reads its own family's entry. Generic reaction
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
   * The person's group attributes, each in [0, 1], drawn by an ensemble
   * (`HumanEnsemble.performers`) or given; an attribute absent reads as its
   * neutral value, which the reader of `HUMAN_ATTRIBUTE_EFFECTS` names. Laws
   * and layers read them from their context; none changes an outcome.
   */
  attributes?: Readonly<
    Partial<Record<IAutoMovieMotionHumanAttribute.Name, number>>
  >;
}
