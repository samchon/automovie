import type { IAutoMovieRigSymmetry } from "@automovie/interface";

import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";

/**
 * The map that changes the left and the right of a figure.
 *
 * Clinical angles have the same sign on both sides, so a limb keeps its values. The
 * parts in the middle bend and turn the other way. So do both upper arms, whose `y` and
 * `twist` have one direction for the whole figure.
 *
 * @param ids Ids of all links, joints, sites and ends.
 */
export function figureMirror(ids: Iterable<string>): IAutoMovieRigSymmetry {
  return {
    id: AutoMovieHumanRigIds.MIRROR,
    map: { type: "mirror", point: { x: 0, y: 0, z: 0 }, normal: { x: 1, y: 0, z: 0 } },
    parts: [...new Set(ids)].flatMap((id): readonly IAutoMovieRigSymmetry.IPart[] => {
      if (!id.startsWith("left")) return [];
      const other: string = `right${id.slice("left".length)}`;
      return [{ from: id, to: other }, { from: other, to: id }];
    }),
    values: [
      ...["spine", "chest", "neck", "head"].flatMap((of) => ["abduction", "twist"].map((axis) => turned(of, axis))),
      ...["leftUpperArm", "rightUpperArm"].flatMap((of) => ["y", "twist"].map((axis) => turned(of, axis))),
    ],
  };
}

function turned(of: string, axis: string): IAutoMovieRigSymmetry.IValue {
  return { coordinate: { of, axis }, factor: -1, offset: 0 };
}
