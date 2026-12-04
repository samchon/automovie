import type {
  IAutoMovieMotionEntityVerdicts,
  IAutoMovieMotionHumanVerdicts,
} from "@automovie/interface";

import { ENTITY_AUDIT_HALVINGS } from "../internal/entity-motion-audit/ENTITY_AUDIT_HALVINGS";
import { readEntityMotionVerdicts } from "../internal/entity-motion-audit/readEntityMotionVerdicts";

/**
 * The verdict report of an entity's motion: the physical bounds any animal,
 * vehicle or fixture plan meets whatever it means to do, read on the frames
 * the film draws of it.
 *
 * Use it as the whole-take check of a non-human motion, such as a legged gait
 * (`AutoMovieMotionLegged.move`), the way `AutoMovieMotionHumanVerdicts` checks
 * a performance. The report has the human report's shape, its findings named
 * by the entity's `subject`, with `act` left empty.
 *
 * The bounds, each the engine's film tolerance (`AutoMovieEngineFilmTolerance`):
 *
 * - `floor`: no drawn solid lies deeper than a rigid contact's press (`RIGID`,
 *   2 mm) under the ground beneath it.
 * - `slip` and `lift`: through each stance window given, a planted effector's
 *   contact neither slides nor leaves the ground by more than a planted foot's
 *   slip (`SLIP`, 5 mm) from where it touched down.
 * - `jump`: no link's origin steps by more than `JUMP` (5 mm): the
 *   displacement still there when the interval around it is `1 / (rate *
 *   2^HALVINGS)` long, 41 microseconds at 24 frames a second, in which a link
 *   at 100 m/s covers 4 mm. A frame interval is halved only for a link whose
 *   displacement departs by more than `JUMP` from the one the quadratic
 *   through the two displacements on each side predicts (the mean of its
 *   neighbours' near an end), as the human report's continuity reads its
 *   joints (`AutoMovieMotionHumanVerdicts`); each halving keeps the half the
 *   link moves farther over, so a step is followed to its instant while fast
 *   smooth motion shrinks with the interval.
 * - `pull`: the root never accelerates downward faster than gravity
 *   (`AutoMovieEngineGravity.STANDARD`), read by the second difference of its
 *   height over consecutive frames: feet and wheels push a body up but never
 *   pull it down, so only a free fall is that fast.
 *
 * `pull` reads metres per second squared and every other bound metres. The
 * worst reading of each bound at each place (a part, an effector, a link or
 * the root) is reported, at its film second. The report reads the plan's
 * frames at `rate` from `from` to `to`, and every stance's start and end; it
 * resolves one pose per frame read and one per halving.
 *
 * Skill and seed change nothing here; the report is a pure function of its
 * inputs.
 */
export namespace AutoMovieMotionEntityVerdicts {
  /**
   * How many times a frame interval whose displacement departs is halved: ten,
   * the human report's five quarterings.
   */
  export const HALVINGS: number = ENTITY_AUDIT_HALVINGS;

  /**
   * Read every bound on an entity's motion.
   *
   * @param props The plan, its model and solids, its stances, the ground and
   *   the frames to read.
   * @returns The report: clean when every bound holds, otherwise each bound's
   *   worst reading at each place.
   */
  export function read<Link extends string>(
    props: IAutoMovieMotionEntityVerdicts.IProps<Link>,
  ): IAutoMovieMotionHumanVerdicts.IReport {
    return readEntityMotionVerdicts(props, HALVINGS);
  }
}
