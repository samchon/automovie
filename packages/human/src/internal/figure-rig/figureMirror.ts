import type { IAutoMovieRigSymmetry } from "@automovie/interface";

import { AutoMovieHumanRigIds } from "../../skeleton/rig/AutoMovieHumanRigIds";

/**
 * The map that changes the left and the right of a figure.
 *
 * Clinical angles have the same sign on both sides, so a limb keeps its values. The
 * parts in the middle bend and turn the other way. So do both upper arms, whose `y` and
 * `twist` have one direction for the whole figure, and both eyes, which turn aside together.
 * A weight of the face changes its side with its name. The places over the liver and the
 * spleen are one place on the two sides.
 *
 * @param ids Ids of all links, joints, sites and ends.
 * @param channels Ids of the weights of the face.
 */
export function figureMirror(
  ids: Iterable<string>,
  channels: readonly string[],
): IAutoMovieRigSymmetry {
  const { SITES } = AutoMovieHumanRigIds;
  const names: ReadonlySet<string> = new Set(ids);
  return {
    id: AutoMovieHumanRigIds.MIRROR,
    map: {
      type: "mirror",
      point: { x: 0, y: 0, z: 0 },
      normal: { x: 1, y: 0, z: 0 },
    },
    parts: [...names, ...channels].flatMap(
      (id): readonly IAutoMovieRigSymmetry.IPart[] => {
        if (id === SITES.liver)
          return [{ from: id, to: SITES.spleen }, { from: SITES.spleen, to: id }];
        const other: string = id.replace(/^left|Left$/u, (side) =>
          side === "left" ? "right" : "Right",
        );
        if (other === id) return [];
        return [
          { from: id, to: other },
          { from: other, to: id },
        ];
      },
    ),
    values: [
      ...["spine", "chest", "neck", "head"].flatMap((of) => ["abduction", "twist"].map((
        axis,
      ) => turned(of, axis))),
      ...["leftUpperArm", "rightUpperArm"].flatMap((of) => ["y", "twist"].map((
        axis,
      ) => turned(of, axis))),
      ...["leftEye", "rightEye"].filter((eye) => names.has(eye)).map((eye) => turned(eye, "twist")),
    ],
  };
}

function turned(of: string, axis: string): IAutoMovieRigSymmetry.IValue {
  return { coordinate: { of, axis }, factor: -1, offset: 0 };
}
