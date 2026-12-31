import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelRig,
} from "@automovie/interface";

import type { ILeggedContact } from "./ILeggedContact";
import type { ISidedJoint } from "./ISidedJoint";
import type { IMidlineTurn } from "./IMidlineTurn";
import { mirrorSides } from "./mirrorSides";

/**
 * State what a rig needs of an animal that stands on its own feet and has a left
 * and a right side, beside what follows from its parts:
 *
 * - Each contact is a site, and one with a chain is an end.
 * - Each link that a foot's chain begins at is borne by those feet.
 * - A foot that `hangs` keeps its place under a body that pitches or rolls.
 * - Left and right change places.
 *
 * What the animal's own rig states stays beside these.
 *
 * @param root The part whose frame the root has. Absent, the model's own frame.
 * @param contacts Where it touches the world.
 * @param own What the animal states of its rig by itself, such as where it rests.
 * @param joints Every joint of the model.
 * @param sites Every site of the model that all its variants have.
 * @param feet Ids of the ends that bear it.
 * @param paired Each id on the left with its counterpart on the right, of joints,
 *   sites and ends. Those that this model lacks are left out.
 * @param hangs Whether its feet stand below it by its weight, as those of an
 *   animal that walks on the ground. False for one that clings to a wall.
 * @param turned Joints of one axis in the middle whose turn changes its sense in
 *   a mirror.
 */
export function stateLeggedRig<Dimension extends string>({
  root, contacts, own, joints, sites, feet, paired, hangs, turned,
}: {
  readonly root?: string;
  readonly contacts: readonly ILeggedContact<Dimension>[];
  readonly own?: IAutoMovieModelDeclaration.IBind<IAutoMovieModelRig, Dimension>;
  readonly joints: readonly ISidedJoint<Dimension>[];
  readonly sites: readonly Readonly<Record<"id", string>>[];
  readonly feet: readonly string[];
  readonly paired: readonly (readonly [left: string, right: string])[];
  readonly hangs: boolean;
  readonly turned?: readonly (string | IMidlineTurn<Dimension>)[];
}): IAutoMovieModelDeclaration.INode<IAutoMovieModelRig, Dimension> {
  const origins = new Map<string, string>();
  for (const { id, rides } of joints)
    if (!origins.has(id)) origins.set(id, rides ?? root ?? "root");
  const supports = new Set(feet);
  const carriers = new Map<string, string[]>();
  const ends: readonly IAutoMovieModelRig.IEnd[] = contacts
    .filter(({ chain }) => chain.length > 0)
    .map(({ id: site, end: id = site, chain, fold }): IAutoMovieModelRig.IEnd => ({
      id,
      from: origins.get(chain[0]!) ?? root ?? "root",
      site,
      ...(hangs && supports.has(id) ? { hangs } : {}),
      ...(fold === undefined ? {} : { bend: { type: "fold" as const, ...fold } }),
    }));
  for (const { id, from } of ends)
    if (supports.has(id)) {
      const names = carriers.get(from);
      if (names === undefined) carriers.set(from, [id]);
      else names.push(id);
    }
  return {
    ...own,
    ...(root === undefined ? {} : { root }),
    sites: [
      ...contacts.map(({ id, at, optional }) => ({
        id,
        at,
        ...(optional ? { optional } : {}),
      })),
      ...(own?.sites ?? []),
    ],
    ends,
    carriers: Array.from(carriers, ([link, ends]) => ({ link, ends })),
    symmetries: [
      mirrorSides(
        joints,
        [...sites, ...contacts, ...ends, ...(own?.sites ?? [])].map(({ id }) => id),
        paired,
        turned ?? [],
      ),
    ],
  };
}
