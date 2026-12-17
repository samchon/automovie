import type { IAutoMovieHumanSegmentJoint } from "@automovie/interface";

import { prepareHumanF1TrunkCarry } from "./prepareHumanF1TrunkCarry";

/**
 * The chain with the thorax's children below suprasternale carried by the
 * trunk's map: each joint centre's offset in the thorax's frame moved along
 * the path by what the map leaves it short of suprasternale's own move.
 * f1's chain, or a chain whose trunk is f1's, is returned as given.
 *
 * @param chain The person's chain after its segment lengths.
 * @returns The chain with the thorax's carried children.
 */
export function humanF1TrunkLengthCarry(
  chain: readonly IAutoMovieHumanSegmentJoint[],
): readonly IAutoMovieHumanSegmentJoint[] {
  const carry: ReturnType<typeof prepareHumanF1TrunkCarry> =
    prepareHumanF1TrunkCarry(chain);
  if (carry === null) return chain;
  return chain.map(
    (joint: IAutoMovieHumanSegmentJoint): IAutoMovieHumanSegmentJoint =>
      joint.parent !== "thorax" || joint.name === "head"
        ? joint
        : { ...joint, offset: carry(joint.offset) },
  );
}
