import { AutoMovieGeometryGarment, AutoMovieGeometryVector3 } from "@automovie/geometry";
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
 */
export function garmentSites(
  layer: string,
  sites: readonly IAutoMovieGarmentTopology.ISite[],
  { id, rest, material }: Pick<IAutoMovieRigLooseSheet, "id" | "material" | "rest">,
): readonly IAutoMovieRigSite[] {
  return sites.flatMap((site): readonly IAutoMovieRigSite[] => {
    const frame: IAutoMovieRigidTransform | null = AutoMovieGeometryGarment.readSite(site, placeOf);
    if (frame === null) return [];
    const points: readonly IAutoMovieRigSiteOnLoose.IPoint[] = (site.type === "face" ? site.weights : rimWeights(site.particles))
      .map((weight, index) => ({ index: site.particles[index]!, weight }))
      .filter(({ weight }) => weight !== 0);
    return [{
      id: `${layer}/${site.id}`,
      on: { type: "loose", id, points, rotation: frame.rotation },
      surface: { type: "point" },
      material,
    }];
  });

  function placeOf(particle: number): IAutoMovieVector3 {
    return { x: rest[3 * particle]!, y: rest[3 * particle + 1]!, z: rest[3 * particle + 2]! };
  }

  function rimWeights(particles: readonly number[]): readonly number[] {
    const chords: readonly number[] = particles.map((particle, index) =>
      AutoMovieGeometryVector3.distance(placeOf(particle), placeOf(particles[(index + 1) % particles.length]!)));
    const length: number = chords.reduce((sum, chord) => sum + chord, 0);
    return chords.map((chord, index) => (chord + chords[(index + chords.length - 1) % chords.length]!) / (2 * length));
  }
}
