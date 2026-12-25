import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type { IAutoMovieResolvedRig } from "@automovie/interface";


/** Number the names of an admitted rig again, for whoever reads names in it. */
export function layoutRig(resolved: IAutoMovieResolvedRig): Reading.IRigLayout {
  const { rig, links, coordinates } = resolved;
  const places: Map<string, number> = new Map(
    links.map(({ id }, link: number): [string, number] => [id, link]),
  );
  return {
    rig,
    links,
    coordinates,
    numbers: Reading.groupRigNumbers(coordinates),
    whole: true,
    freedoms: [],
    names: Reading.numberRigNames(rig, Reading.openReport()),
    places: rig.links.map(({ id }): number => places.get(id)!),
  };
}
