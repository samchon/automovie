import type { IAutoMovieEnvironmentDeclaration, IAutoMoviePartSpace } from "@automovie/interface";

/** Sine of half the lean, which is 8.03 degrees. */
const HALF_SINE: number = 0.07;

/** Lean a whole place by some 8 degrees about its `+X`, or give `null` for one with terrain, which stays upright. */
export function leanPlace(
  declaration: IAutoMovieEnvironmentDeclaration,
): IAutoMovieEnvironmentDeclaration | null {
  if (declaration.frame) throw new RangeError("The place already states where it stands.");
  if (hasTerrain(declaration)) return null;
  return {
    ...declaration,
    frame: {
      position: { x: 0, y: 0, z: 0 },
      rotation: { x: HALF_SINE, y: 0, z: 0, w: Math.sqrt(1 - HALF_SINE * HALF_SINE) },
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
