import type { AutoMovieGeometryBodySolveOperations as Solve } from "@automovie/geometry";

import type { IBodyCarrier } from "./IBodyCarrier";
import type { IBodyDemand } from "./IBodyDemand";

/**
 * Prepare the reading of what carries each hold of a group at one instant.
 *
 * Every pose must show the stated reference of its actor when it is read. A
 * carrier that has a place of its own to keep, such as a hand in a clasp, counts
 * from that place, because the reference may miss it. Both hands of a clasp then
 * name the same relation.
 *
 * A bone of a performer outside the group carries nothing, and its hold stays in
 * the world.
 *
 * @param actors The names of the actors, in order, and the number of variables of each.
 */
export function prepareBodyCarriers(actors: readonly { readonly id: string; readonly count: number }[]) {
  const order = new Map(actors.map(({ id }, i) => [id, i]));
  return function read(
    demands: readonly (IBodyDemand | null)[],
    poses: readonly Solve.IArticulatedPose[],
  ): readonly (readonly (IBodyCarrier | null)[])[] {
    return demands.map((demand) => demand?.holds.map(({ terms: { on } }): IBodyCarrier | null => {
      const actor: number | undefined = on ? order.get(on.performer) : undefined;
      const other: IBodyDemand | null = actor === undefined ? null : demands[actor]!;
      if (!on || actor === undefined || !other) return null;
      const own = other.holds.find(({ bone, limb, exact, target, attitude }) =>
        limb && exact && target && attitude && bone === on.bone);
      const pose: Solve.IArticulatedPose = poses[actor]!;
      return { actor, count: actors[actor]!.count, pose, bone: on.bone, grip: on.grip ?? [],
        reference: own ? { position: own.target!, rotation: own.attitude! } : pose.frame(on.bone) };
    }) ?? []);
  };
}
