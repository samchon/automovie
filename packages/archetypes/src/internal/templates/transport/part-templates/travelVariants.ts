import type { IAutoMoviePartAssembly, IAutoMoviePartAxis } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import type { IPartTravel } from "./IPartTravel";

/**
 * Join two ports by a joint under one option and for good under the other.
 *
 * The control of the joint and whatever else rests on it go with the joint.
 */
export function travelVariants(
  name: string,
  joint: IAutoMoviePartAxis,
  { axis, moving, fixed }: IPartTravel,
): readonly IAutoMoviePartAssembly.IVariant[] {
  return [
    { when: { axis, option: moving }, joins: { [name]: joint } },
    { when: { axis, option: fixed }, joins: { [name]: AutoMovieArchetypePart.fixed(joint.from, joint.to) } },
  ];
}
