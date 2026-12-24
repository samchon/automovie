import type {
  IAutoMovieEnvironmentCollisionShape,
  IAutoMovieRigSolid,
} from "@automovie/interface";

/**
 * Read a thing of the environment as a solid of a link that rests at the origin of the
 * world.
 *
 * No distance reads its material, so one without a material has its own id there.
 */
export function obstacleSolid(
  { id, material, frame, geometry }: IAutoMovieEnvironmentCollisionShape,
): IAutoMovieRigSolid {
  const named: Pick<IAutoMovieRigSolid, "id" | "material"> = {
    id,
    material: material?.id ?? id,
  };
  if (geometry.kind === "ground")
    return { ...named, kind: "terrain", ground: geometry };
  if (geometry.kind === "hull")
    return { ...named, kind: "hull", points: [...geometry.points], transform: frame };
  return { ...geometry, ...named, transform: frame };
}
