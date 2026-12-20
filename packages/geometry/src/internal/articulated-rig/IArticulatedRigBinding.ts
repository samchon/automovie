import type { IPreparedArticulation } from "./IPreparedArticulation";

/**
 * An admitted rig's links and its one name index, kept apart from its authored
 * sheet order.
 *
 * A place is an index of the parent-first order; a sheet index is the link's
 * position in the authored list.
 */
export interface IArticulatedRigBinding<Bone extends string> {
  /** The admitted links by place. */
  ordered: readonly IPreparedArticulation<Bone>[];

  /** Each place's link name. */
  bones: readonly Bone[];

  /** Each admitted name's place. */
  places: ReadonlyMap<Bone, number>;

  /** Each place's parent place; -1 at the root. */
  parents: readonly number[];

  /** Each place's child places, in sheet order. */
  children: readonly (readonly number[])[];

  /** Each place's sheet index. */
  sheet: readonly number[];
}
