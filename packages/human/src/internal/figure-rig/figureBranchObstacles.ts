import type {
  IAutoMovieGarmentWearer,
  IAutoMovieRigLink,
} from "@automovie/interface";

/**
 * Use only the physical surfaces of the attached parts, in the current
 * fitting pose. A decorative link has no solids and contributes no obstacle.
 */
export function figureBranchObstacles(
  links: readonly IAutoMovieRigLink[],
  positionsOf: (part: string) => ArrayLike<number>,
): Pick<IAutoMovieGarmentWearer, "obstacles"> {
  const obstacles = links.flatMap(({ solids }) =>
    solids.flatMap((shape) =>
      shape.kind === "mesh"
        ? [
            {
              id: shape.id,
              closed: shape.closed,
              mesh: {
                positions: Array.from(positionsOf(shape.id)),
                indices: shape.indices,
                normals: null,
                uvs: null,
                skin: null,
              },
            },
          ]
        : [],
    ),
  );
  return obstacles.length ? { obstacles } : {};
}
