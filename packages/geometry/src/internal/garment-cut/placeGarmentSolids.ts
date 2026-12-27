import type {
  IAutoMovieGarmentCut,
  IAutoMovieGarmentTopology,
  IAutoMovieMaterial,
  IAutoMovieModelPart,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { compose } from "../rigid-transforms/transform/compose";
import { of } from "../rigid-transforms/transform/of";
import { nameGarmentPart } from "./nameGarmentPart";
import { readGarmentSite } from "./readGarmentSite";

/**
 * Put the solids of a garment on its cloth, as parts of a model.
 *
 * A solid whose site is folded to nothing has no place and is left out.
 *
 * @param positions Where each draw vertex of the cloth lies, as `XYZ` triples.
 * @returns The parts, for each of them the point of the cloth that carries it, and the materials.
 */
export function placeGarmentSolids(
  layer: string,
  { solids, topology }: Pick<IAutoMovieGarmentCut, "solids"> & {
    readonly topology: Pick<IAutoMovieGarmentTopology, "particles" | "sites"> | null;
  },
  positions: ArrayLike<number>,
  fastened?: readonly string[],
): {
  readonly parts: readonly IAutoMovieModelPart[];
  readonly carriers: readonly IAutoMovieVector3[];
  readonly materials: readonly IAutoMovieMaterial[];
} {
  const parts: IAutoMovieModelPart[] = [];
  const carriers: IAutoMovieVector3[] = [];
  const materials: IAutoMovieMaterial[] = [];
  if (!solids?.length || !topology?.sites)
    return { parts, carriers, materials };
  // Any draw vertex of a particle shows where it lies.
  const rows: number[] = [];
  for (const [row, particle] of topology.particles.entries())
    rows[particle] =
    row;
  for (const { id, site: host, forms, material } of solids) {
    const site = topology.sites.find((one) => one.id === host);
    const frame: IAutoMovieRigidTransform | null = site
      ? readGarmentSite(
          site,
          (particle) => {
            const at: number = 3 * rows[particle]!;
            return {
              x: positions[at]!,
              y: positions[at + 1]!,
              z: positions[at + 2]!,
            };
          },
          fastened,
        )
      : null;
    if (!frame) continue;
    const own: string = nameGarmentPart(layer, id);
    // Two layers may call different materials alike.
    if (material) materials.push({ ...material, id: own });
    for (const [form, { geometry, transform }] of forms.entries()) {
      carriers.push(frame.position);
      parts.push({
        id: nameGarmentPart(layer, id, form),
        name: id,
        geometry,
        material: material ? own : null,
        attachedBone: null,
        transform: compose(of(frame.position, frame.rotation), transform),
      });
    }
  }
  return { parts, carriers, materials };
}
