import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieRigSolid,
} from "@automovie/interface";

/**
 * A fixed thing of an environment as a solid in the world.
 *
 * @param unknown The material of a thing that states none.
 */
export function anchoredSolid(
  { id, material, frame, geometry }: IAutoMovieEnvironmentCollisionShape,
  unknown: string,
): IAutoMovieRigSolid {
  const named: Pick<IAutoMovieRigSolid, "id" | "material"> = {
    id,
    material: material?.id ?? unknown,
  };
  if (geometry.kind === "ground")
    return { ...named, kind: "terrain", ground: geometry };
  if (geometry.kind === "hull")
    return { ...named, kind: "hull", points: [...geometry.points], transform: frame };
  return { ...geometry, ...named, transform: frame };
}
