import type {
  IAutoMovieHumanBodyLane,
  IAutoMovieHumanBodyLaneInterim,
} from "@automovie/interface";

import { humanBodyLaneInterimOf } from "../../internal/body-anatomy/body-lane-interim/humanBodyLaneInterimOf";

/**
 * The body lane's input for a person while some of its laws are still owed
 * (#3044's rule for priors the campaign has not yet replaced: read from the
 * construction that produces them today, listed as remaining, never refit). The
 * trunk's owed values come from the old trunk's solve
 * (`AutoMovieHumanTrunkInterim`, `AutoMovieHumanMassInterim`), and the spine
 * joints from the remaining legacy trunk. Limb originals and the full bind
 * skeleton consume the same independent local rest/source owners. The arm, the
 * digits, the foot and the toes take their sections from the person's tapes,
 * the published digit joints and the reference set's outline tables
 * (`AutoMovieHumanArmInterim`, `AutoMovieHumanDigitInterim`,
 * `AutoMovieHumanFootInterim`); no old limb chain is read (`log-body.md`).
 *
 * Published values and landed laws are read as they are: the trunk's boxes,
 * heights and back profile (`AutoMovieHumanTrunkViews`,
 * `AutoMovieHumanTrunkLaws`), the leg's tapes, sites, thigh depth and bone
 * place (`AutoMovieHumanLegLaws`), the foot's instep and ball lengths.
 */
export namespace AutoMovieHumanBodyLaneInterim {
  /**
   * The lane's input.
   *
   * @param input The person, the old constructions and the skeleton.
   * @returns The body lane's input.
   */
  export function of(
    input: IAutoMovieHumanBodyLaneInterim.IInput,
  ): IAutoMovieHumanBodyLane.IInput {
    return humanBodyLaneInterimOf(input);
  }
}
