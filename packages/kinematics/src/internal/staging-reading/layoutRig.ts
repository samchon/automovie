import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";

/** Number the names of an admitted rig again, for whoever reads names in it. */
export function layoutRig(resolved: IAutoMovieResolvedRig): AutoMovieGeometryRigReadingOperations.IRigLayout {
  const { rig, links, coordinates } = resolved;
  const places: Map<string, number> = new Map(
    links.map(({ id }, link: number): [string, number] => [id, link]),
  );
  return {
    rig,
    links,
    coordinates,
    numbers: AutoMovieGeometryRigReadingOperations.groupRigNumbers(coordinates),
    whole: true,
    freedoms: [],
    names: AutoMovieGeometryRigReadingOperations.numberRigNames(rig, AutoMovieGeometryRigReadingOperations.openReport()),
    places: rig.links.map(({ id }): number => places.get(id)!),
  };
}
