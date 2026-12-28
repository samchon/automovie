import type { IAutoMovieEnvironmentDeclaration, IAutoMoviePartSpace } from "@automovie/interface";

/** Lean a whole place by 8 degrees about its `+X`, or give `null` for one with terrain, which stays upright. */
export function leanPlace(
  declaration: IAutoMovieEnvironmentDeclaration,
): IAutoMovieEnvironmentDeclaration | null {
  if (declaration.frame) throw new RangeError("The place already states where it stands.");
  if (hasTerrain(declaration)) return null;
  const half: number = (8 * Math.PI) / 360;
  return {
    ...declaration,
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: Math.sin(half), y: 0, z: 0, w: Math.cos(half) },
    },
  };
}

function hasTerrain(
  { entries, space }: Pick<IAutoMoviePartSpace.Layout, "entries"> & Pick<IAutoMovieEnvironmentDeclaration, "space">,
): boolean {
  const within = ({ layout, children = [] }: IAutoMoviePartSpace): boolean =>
    (layout !== undefined && hasTerrain(layout)) || children.some((child) => within(child.space));
  return (
    entries.some((entry) => entry.type === "place" && entry.content.type === "terrain") ||
    (space !== undefined && within(space))
  );
}
