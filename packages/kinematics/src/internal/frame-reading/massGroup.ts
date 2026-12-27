import type { IFrameScene } from "./IFrameScene";
import { carriedThrough } from "./carriedThrough";

/**
 * Numbers of the bodies whose common mass is asked, with all that they carry, ascending.
 *
 * A relation gives one side its place by the share of its `lead` and the other side by the
 * rest. Whatever has a part of its place from a body of the group belongs to the group.
 */
export function massGroup(
  relations: IFrameScene["relations"],
  bodies: Int32Array,
): readonly number[] {
  return [...carriedThrough(relations, bodies)].sort(
    (a: number, b: number): number => a - b,
  );
}
