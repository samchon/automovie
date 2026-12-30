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
  const sites = new Map<string, IAutoMovieGarmentTopology.ISite>();
  for (const site of topology.sites)
    if (!sites.has(site.id)) sites.set(site.id, site);
  const frames = new Map<string, IAutoMovieRigidTransform | null>();
  let shut: ReadonlySet<string> | undefined;
  // Any draw vertex of a particle shows where it lies. Delay the reverse table
  // until a named site actually needs a point of the cloth.
  let rows: number[] | undefined;
  function at(particle: number): IAutoMovieVector3 {
    if (!rows) {
      rows = [];
      for (const [row, id] of topology!.particles.entries()) rows[id] = row;
    }
    const i = 3 * rows[particle]!;
    return { x: positions[i]!, y: positions[i + 1]!, z: positions[i + 2]! };
  }
  for (const { id, site: host, forms, material } of solids) {
    let frame = frames.get(host);
    if (frame === undefined) {
      const site = sites.get(host);
      if (site?.type === "face" && site.stops?.length && fastened?.length && solids.length > 1)
        shut ??= new Set(fastened);
      frame = site ? readGarmentSite(site, at, shut ?? fastened) : null;
      frames.set(host, frame);
    }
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
