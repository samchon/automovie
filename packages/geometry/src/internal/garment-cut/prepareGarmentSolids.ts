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
import type { IPlacedGarmentSolids } from "./IPlacedGarmentSolids";
import { nameGarmentPart } from "./nameGarmentPart";
import { readGarmentSite } from "./readGarmentSite";

/**
 * Prepare the solids of one cut garment, to be put on its cloth at any number of places of that cloth.
 *
 * The sites are looked up once, and so is the draw vertex of each particle, at the first
 * placing that needs one. The cut must stay as it is while the result is in use.
 *
 * @returns A function that takes where each draw vertex of the cloth lies, as `XYZ` triples, and
 *   the ids of the closures that are shut. It returns the solids as parts of a model.
 */
export function prepareGarmentSolids(
  layer: string,
  { solids = [], topology }: Pick<IAutoMovieGarmentCut, "solids"> & {
    readonly topology: Pick<IAutoMovieGarmentTopology, "particles" | "sites"> | null;
  },
): (
  positions: ArrayLike<number>,
  fastened?: readonly string[],
) => IPlacedGarmentSolids {
  const sites: Map<string, IAutoMovieGarmentTopology.ISite> = new Map();
  if (solids.length)
    for (const site of topology?.sites ?? [])
      if (!sites.has(site.id)) sites.set(site.id, site);
  // Any draw vertex of a particle shows where it lies.
  let rows: number[] | undefined;
  function rowOf(particle: number): number {
    if (!rows) {
      rows = [];
      for (const [row, id] of topology!.particles.entries()) rows[id] = row;
    }
    return rows[particle]!;
  }
  return (positions, fastened) => {
    const parts: IAutoMovieModelPart[] = [];
    const carriers: IAutoMovieVector3[] = [];
    const materials: IAutoMovieMaterial[] = [];
    const omitted: IPlacedGarmentSolids.IOmitted[] = [];
    const frames: Map<string, IAutoMovieRigidTransform | null> = new Map();
    let shut: ReadonlySet<string> | undefined;
    const at = (particle: number): IAutoMovieVector3 => {
      const i: number = 3 * rowOf(particle);
      return { x: positions[i]!, y: positions[i + 1]!, z: positions[i + 2]! };
    };
    for (const { id, site: host, forms, material } of solids) {
      const site: IAutoMovieGarmentTopology.ISite | undefined = sites.get(host);
      if (!site) {
        omitted.push({ solid: id, site: host, reason: "missing" });
        continue;
      }
      let frame = frames.get(host);
      if (frame === undefined) {
        if (site.type === "face" && site.stops?.length && fastened?.length && solids.length > 1)
          shut ??= new Set(fastened);
        frame = readGarmentSite(site, at, shut ?? fastened);
        frames.set(host, frame);
      }
      if (!frame) {
        omitted.push({ solid: id, site: host, reason: "folded" });
        continue;
      }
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
    return { parts, carriers, materials, omitted };
  };
}
