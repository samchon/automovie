import type {
  IAutoMovieMotionEntityVerdicts,
  IAutoMovieMotionHumanVerdicts,
} from "@automovie/interface";

import { ENTITY_AUDIT_HALVINGS } from "../internal/entity-motion-audit/ENTITY_AUDIT_HALVINGS";
import { readEntityMotionVerdicts } from "../internal/entity-motion-audit/readEntityMotionVerdicts";

/**
 * The verdict report of an entity's motion: the physical bounds any animal,
 * vehicle or fixture plan meets, read on the frames the film draws of it.
 *
 * It checks a non-human take, such as `AutoMovieMotionLegged.move`, the way
 * `AutoMovieMotionHumanVerdicts` checks a performance, in the same report
 * shape with findings named by the entity's `subject` and `act` empty. Each
 * bound is a film tolerance (`AutoMovieEngineFilmTolerance`):
 *
 * - `floor`: no drawn solid lies deeper than `RIGID` (2 mm) under the ground.
 * - `slip` and `lift`: through each stance window, a planted effector's
 *   contact moves no more than `SLIP` (5 mm) from its touchdown.
 * - `jump`: no link origin steps by more than `JUMP` (5 mm) over an interval
 *   of `1 / (rate * 2^HALVINGS)` (41 µs at 24 fps). An interval is halved
 *   only for a link whose displacement departs by more than `JUMP` from the
 *   quadratic through its neighbours, keeping the half it moves farther
 *   over, as `AutoMovieMotionHumanVerdicts` reads continuity.
 * - `pull`: the root never accelerates downward faster than
 *   `AutoMovieEngineGravity.STANDARD`, by the second difference of its
 *   height, since supports push but never pull.
 *
 * `pull` reads m/s² and the rest metres. Each bound's worst reading per
 * place (a part, an effector, a link or the root) is reported at its film
 * second. Frames are read at `rate` from `from` to `to` plus every stance's
 * ends, one pose per frame and halving. Skill and seed change nothing; the
 * report is a pure function of its inputs.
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
