import { AutoMovieCoreSolidVector } from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanSegmentJoint,
} from "@automovie/interface";

import { prepareHumanF1TrunkCarry } from "../../trunk/f1-trunk-length/prepareHumanF1TrunkCarry";
import { HUMAN_F1_PLACING_CHAIN } from "../f1-placing/HUMAN_F1_PLACING_CHAIN";
import { HUMAN_F1_CENTRES_ANCHORS } from "./HUMAN_F1_CENTRES_ANCHORS";
import { humanF1CentresJoint } from "./humanF1CentresJoint";
import { humanF1CentresPlaced } from "./humanF1CentresPlaced";

/** Register scaled material landmarks on the actual chain. A thorax without
 * requested wall points never constructs a trunk transport.
 */
export function prepareHumanAnchoredLocals(
  chain: readonly IAutoMovieHumanSegmentJoint[],
  local: (name: string) => AutoMovieVector3Tuple,
): (name: string) => AutoMovieVector3Tuple {
  let carry: ReturnType<typeof prepareHumanF1TrunkCarry> | undefined;
  return (name: string): AutoMovieVector3Tuple => {
    const base: AutoMovieVector3Tuple = local(name);
    const anchor: string | undefined = HUMAN_F1_CENTRES_ANCHORS[name];
    const frame: string = humanF1CentresPlaced(name).frame;
    if (anchor === undefined) {
      if (frame !== "thorax") return base;
      if (carry === undefined) carry = prepareHumanF1TrunkCarry(chain);
      return carry === null ? base : carry(base);
    }
    const own: IAutoMovieHumanSegmentJoint = humanF1CentresJoint(chain, anchor);
    if (own.parent !== frame)
      throw new Error("the anchor " + anchor + " does not stand in the frame of " + name);
    const stored: IAutoMovieHumanSegmentJoint = humanF1CentresJoint(
      HUMAN_F1_PLACING_CHAIN,
      anchor,
    );
    if (own.offset.every((x: number, k: number): boolean => Object.is(x, stored.offset[k])))
      return base;
    return AutoMovieCoreSolidVector.add(
      base,
      AutoMovieCoreSolidVector.sub(own.offset, stored.offset),
    );
  };
}
