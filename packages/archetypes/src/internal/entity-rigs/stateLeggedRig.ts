import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelEntity,
  IAutoMovieModelRig,
} from "@automovie/interface";

import type { ISidedJoint } from "./ISidedJoint";
import { mirrorSides } from "./mirrorSides";

/**
 * State what a rig needs of an animal that stands on its own feet and has a left
 * and a right side, beside what follows from its parts:
 *
 * - Each link that a foot's chain begins at is borne by those feet.
 * - A foot that `hangs` keeps its place under a body that pitches or rolls.
 * - Left and right change places.
 *
 * What the animal's own rig states stays beside these.
 *
 * @param entity The animal's links and contacts.
 * @param joints Every joint of the model.
 * @param sites Every site of the model that all its variants have.
 * @param feet Ids of the effectors that bear it.
 * @param paired Each id on the left with its counterpart on the right, of joints,
 *   sites and effectors. Those that this model lacks are left out.
 * @param hangs Whether its feet stand below it by its weight, as those of an
 *   animal that walks on the ground. False for one that clings to a wall.
 * @param turned Joints of one axis in the middle whose turn changes its sense in
 *   a mirror.
 */
export function stateLeggedRig<Dimension extends string>({
  entity, joints, sites, feet, paired, hangs, turned,
}: {
  readonly entity: IAutoMovieModelDeclaration.INode<IAutoMovieModelEntity, Dimension>;
  readonly joints: readonly ISidedJoint[];
  readonly sites: readonly Readonly<Record<"id", string>>[];
  readonly feet: readonly string[];
  readonly paired: readonly (readonly [left: string, right: string])[];
  readonly hangs: boolean;
  readonly turned?: readonly string[];
}): IAutoMovieModelDeclaration.INode<IAutoMovieModelEntity, Dimension> {
  const ends: readonly IAutoMovieModelRig.IEnd[] = entity.effectors
    .filter(({ id }) => feet.includes(id))
    .map(({ id, chain }): IAutoMovieModelRig.IEnd => ({
      id,
      from: joints.find((joint) => joint.id === chain[0])?.rides ?? entity.root ?? "root",
      site: id,
      ...(hangs ? { hangs } : {}),
    }));
  return {
    ...entity,
    rig: {
      ...entity.rig,
      ends,
      carriers: [...new Set(ends.map(({ from }) => from))].map((link) => ({
        link,
        ends: ends.filter(({ from }) => from === link).map(({ id }) => id),
      })),
      symmetries: [
        mirrorSides(
          joints,
          [...sites, ...entity.effectors, ...(entity.rig?.sites ?? [])].map(
            ({ id }) => id,
          ),
          paired,
          turned ?? [],
        ),
      ],
    },
  };
}
