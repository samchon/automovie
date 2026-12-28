import type { IAutoMovieModelCoupling } from "@automovie/interface";

import { MEASURE } from "../../authored-measures/MEASURE";
import type { IPartMechanism } from "./IPartMechanism";
import type { PartMeasure } from "./PartMeasure";

type Coupling = NonNullable<IPartMechanism["couplings"]>[number];

/**
 * A joint that goes at a fixed ratio to another one, as a flap goes with its lever.
 *
 * @param follower The joint that follows, whose `drive` is `follower`.
 * @param leader The joint that leads it.
 * @param ratio The way of the follower over that of the leader. Absent, both go alike.
 */
export function following(
  follower: string,
  leader: string,
  ratio?: number,
): IAutoMovieModelCoupling;
export function following(
  follower: string,
  leader: string,
  ratio: PartMeasure,
): Coupling;
export function following(
  follower: string,
  leader: string,
  ratio: PartMeasure = 1,
): Coupling {
  return {
    type: "sum",
    id: `${follower}Follows`,
    terms: [
      { coordinate: { of: follower }, factor: 1 },
      { coordinate: { of: leader }, factor: MEASURE.times(-1, ratio) },
    ],
    range: { least: 0, most: 0 },
  };
}
