import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigLoose,
  IAutoMovieRigMaterial,
  IAutoMovieStagedSamplePresent,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsStagedSampling } from "@automovie/kinematics";

/**
 * The material of a body where it is touched: that of the loose part on which the touched
 * site lies, else that of the solid that lies nearest to the point, else, for a body
 * without a solid, that of the nearest loose part.
 *
 * @param site Number of the touched site, or -1 where the touch names none.
 * @param search How the nearest solid is found, where a caller asks for many touches.
 * @returns Undefined when there is no matter, or its material is not declared.
 */
export function matterAt(
  rig: Pick<IAutoMovieResolvedRig, "rig" | "links" | "sites">,
  sample: Pick<IAutoMovieStagedSamplePresent, "frames" | "loose">,
  site: number,
  point: IAutoMovieVector3,
  search: AutoMovieKinematicsStagedSampling.SolidSearch =
    AutoMovieKinematicsStagedSampling.prepareNearestSolid,
): IAutoMovieRigMaterial | undefined {
  function looseMaterial(part: number): string | undefined {
    const loose: IAutoMovieRigLoose | undefined = rig.rig.loose?.[part];
    return loose && "material" in loose ? loose.material : undefined;
  }
  let material: string | undefined = looseMaterial(rig.sites[site]?.loose ?? -1) ??
    search(rig)(sample, point)?.solid.material;
  let least: number = Infinity;
  for (
    const [part, points] of
    material === undefined ? sample.loose.entries() : []
  ) {
    const distance: number =
      AutoMovieKinematicsStagedSampling.nearestLoosePoint(points, point)
        ?.distance ?? Infinity;
    if (distance < least) [material, least] = [looseMaterial(part), distance];
  }
  return rig.rig.materials?.find(({ id }): boolean => id === material);
}
