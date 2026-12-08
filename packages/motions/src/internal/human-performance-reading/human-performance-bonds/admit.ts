import type {
  IAutoMovieMotionPropWear,
  IAutoMovieMotionPropWearLink,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import type { IBound } from "./IBound";
import type { Refused } from "./Refused";
import { limbOf } from "./limbOf";

/**
 * The limbs a link binds, refusing a malformed link.
 */
export function admit(
  wearer: string,
  wear: IAutoMovieMotionPropWear,
  link: IAutoMovieMotionPropWearLink,
): readonly IBound[] {
  function refuse(
    axis: string,
    value: Refused,
    reason: string,
    fix: string,
  ): never {
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      performer: wearer,
      axis: `wears.link.${axis}`,
      value,
      reason,
      fix,
    });
  }
  if (link.slack < 0)
    refuse(
      "slack",
      link.slack,
      "a binding's slack is a length of zero or more",
      "give the chain's or the rope's free length in metres",
    );
  const first: IBound =
    limbOf(wear.bone) ??
    refuse(
      "bone",
      wear.bone,
      `${wear.prop} is worn on ${wear.bone}, which no limb carries`,
      "bind a wrist, a forearm, an ankle or a shin",
    );
  if (link.type === "target") return [first];
  const second: IBound =
    limbOf(link.bone) ??
    refuse(
      "bone",
      link.bone,
      `${link.bone} lies on no limb`,
      "link a bone of another limb, such as the other wrist",
    );
  if (second.limb === first.limb)
    refuse(
      "bone",
      link.bone,
      `${wear.bone} and ${link.bone} lie on one limb`,
      "link a bone of another limb, such as the other wrist",
    );
  return [first, second];
}
