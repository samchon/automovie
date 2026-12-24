import type { IAutoMovieAffordance } from "@automovie/interface";

import type { IJointTraits } from "./IJointTraits";
import { JOINT_TRAITS } from "./JOINT_TRAITS";

/** How a joint of this name moves, or `undefined` for a contact, which does not move by itself. */
export function jointTraits(kind: IAutoMovieAffordance["kind"]): IJointTraits | undefined {
  return kind !== undefined && Object.hasOwn(JOINT_TRAITS, kind)
    ? JOINT_TRAITS[kind as keyof typeof JOINT_TRAITS]
    : undefined;
}
