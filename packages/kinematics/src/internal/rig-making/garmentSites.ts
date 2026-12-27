import { AutoMovieGeometryGarment } from "@automovie/geometry";
import type {
  IAutoMovieGarmentTopology,
  IAutoMovieRigLooseSheet,
  IAutoMovieRigSite,
  IAutoMovieRigSiteOnLoose,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Put the sites of a garment on the points of its sheet, as `<layer>/<site>`.
 *
 * The frame is that of the garment. Its `+Y` leads out of a surface, and away from the cloth
 * at an edge or a mouth. A site whose cloth is folded to nothing has no frame and is left
 * out.
 *
 * The middle of a mouth is the mean of its rim over the length, so each point weighs half
 * of the two pieces that meet in it.
 *
 * @param numbers The point of each particle.
 */
export function garmentSites(
  layer: string,
  sites: readonly IAutoMovieGarmentTopology.ISite[],
  { id, rest, material }: Pick<IAutoMovieRigLooseSheet, "id" | "material" | "rest">,
  numbers: readonly number[],
  fastened?: readonly string[],
): readonly IAutoMovieRigSite[] {
  return sites.flatMap((raw): readonly IAutoMovieRigSite[] => {
    const site: IAutoMovieGarmentTopology.ISite = AutoMovieGeometryGarment.resolveSite(raw, fastened);
    const frame: IAutoMovieRigidTransform | null = AutoMovieGeometryGarment.readSite(site, placeOf);
    if (frame === null) return [];
    const shares: Map<number, number> = new Map();
    for (
      const [index, weight] of
      (site.type === "face"
        ? site.weights
        : AutoMovieGeometryGarment.rimWeights(site.particles.map(placeOf))).entries()
    ) {
      const point: number = numbers[site.particles[index]!]!;
      shares.set(point, (shares.get(point) ?? 0) + weight);
    }
    const points: readonly IAutoMovieRigSiteOnLoose.IPoint[] = [...shares]
      .map(([index, weight]) => ({ index, weight })).filter(({ weight }) => weight !== 0);
    return [{
      id: `${layer}/${site.id}`,
      on: { type: "loose", id, points, rotation: frame.rotation },
      surface: { type: "point" },
      material,
    }];
  });

  function placeOf(particle: number): IAutoMovieVector3 {
    const at: number = 3 * numbers[particle]!;
    return { x: rest[at]!, y: rest[at + 1]!, z: rest[at + 2]! };
  }
}
