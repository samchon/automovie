import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { humanF1CentresPlaced } from "../../native-body/f1-centres/humanF1CentresPlaced";
import { prepareHumanF1TrunkCarry } from "./prepareHumanF1TrunkCarry";

/**
 * A thorax datum's local coordinates at a person: its stored coordinates
 * moved along the path as `carry` moves a joint centre.
 *
 * @param name The datum's name in `AutoMovieHumanF1Placing.POINTS`; it must
 *   stand in the thorax's frame.
 * @param local Its stored local coordinates, mm.
 * @param chain The person's chain.
 * @returns Its local coordinates at the person.
 */
export function humanF1TrunkLengthLocal(
  name: string,
  local: AutoMovieVector3Tuple,
  chain: readonly IAutoMovieHumanSegmentJoint[],
): AutoMovieVector3Tuple {
  if (humanF1CentresPlaced(name).frame !== "thorax")
    throw new Error("Expected a thorax datum: " + name);
  const carry: ReturnType<typeof prepareHumanF1TrunkCarry> =
    prepareHumanF1TrunkCarry(chain);
  return carry === null ? local : carry(local);
}
