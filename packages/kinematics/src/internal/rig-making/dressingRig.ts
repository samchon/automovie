import { AutoMovieGeometryGarment } from "@automovie/geometry";
import type {
  IAutoMovieGarmentTopology,
  IAutoMovieModelProducts,
  IAutoMovieRigLooseSheet,
  IAutoMovieRigSite,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import {
  AutoMoviePhysicsGarmentSheet,
  AutoMoviePhysicsLinkInertia,
} from "@automovie/physics";

import type { IMadeRig } from "./IMadeRig";
import type { IRigFinding } from "./IRigFinding";
import { clothMaterials } from "./clothMaterials";
import { garmentSites } from "./garmentSites";
import { garmentSolids } from "./garmentSolids";
import { looseId } from "./looseId";
import { rigAnswer } from "./rigAnswer";
import { rigFinding } from "./rigFinding";
import { rigLosses } from "./rigLosses";
import { sewnPoints } from "./sewnPoints";

/**
 * Make the rig of a dressing: one loose sheet for each layer, where it lies on the neutral
 * wearer.
 *
 * Nothing holds the sheets, and the one link has no matter. A staging puts the wearer into
 * them. A layer lies over all layers inside of it. A site of a garment follows the points
 * that carry it and is called `<layer>/<site>`. A solid of a garment lies on the points of its
 * site. A layer that is not sewn has no mass and is left out with an error.
 *
 * @param layers The fitted layers, the innermost first.
 */
export function dressingRig(
  id: string,
  layers: readonly IAutoMovieModelProducts.ILayer[],
): IAutoMovieStagingResult<IMadeRig, IMadeRig> {
  const errors: IRigFinding[] = [];
  const losses: [name: string, reason: string][] = [];
  const taken = new Set([ROOT]);
  const inner: string[] = [];
  const loose: IAutoMovieRigLooseSheet[] = [];
  const sites: IAutoMovieRigSite[] = [];
  for (const [index, layer] of layers.entries()) {
    const topology: IAutoMovieGarmentTopology | null = layer.cut.topology;
    if (topology === null) {
      errors.push(rigFinding({
        kind: "missing",
        segments: ["layers", index, "garment"],
        value: layer.id,
        expected: "A garment that is sewn",
        reason: `The garment of "${layer.id}" states no density, so its pieces are not sewn and have no mass. The rig does without them.`,
        fix: "State the density of the garment.",
      }));
      continue;
    }
    const shut: readonly string[] = layer.support.fastened ?? [];
    if (shut.length > 0)
      losses.push([layer.id, "A closure that is shut stays shut throughout the staging."]);
    const ties: number[] = [];
    const points: readonly number[] = sewnPoints(topology, shut, {
      cut: layer.cut,
      ties,
    });
    let name = looseId(layer.id, taken);
    while (taken.has(name)) name = looseId(name, taken);
    taken.add(name);
    const sheet: IAutoMovieRigLooseSheet = AutoMoviePhysicsGarmentSheet.write(
      layer.cut,
      topology,
      layer.support.fabric,
      layer.surface.mesh.positions,
      name,
      points,
      inner.slice(),
    );
    inner.push(sheet.id);
    const drawn: readonly IAutoMovieGarmentTopology.ISite[] = topology.sites ??
      [];
    const placed: readonly IAutoMovieRigSite[] = garmentSites(
      layer.id,
      drawn,
      sheet,
      points,
      shut,
    );
    if (placed.length < drawn.length)
      losses.push([layer.id, "A site whose cloth is folded to nothing has no frame and is left out."]);
    const solids = garmentSolids(layer.id, layer.cut.solids ?? [], placed);
    loose.push({
      ...sheet,
      ...(ties.length && { ties: Uint32Array.from(ties) }),
      parts: [AutoMovieGeometryGarment.namePart(layer.id)],
      ...(solids.carries.length > 0 && { carries: solids.carries }),
    });
    sites.push(...solids.sites);
  }
  const rig: IMadeRig = {
    type: "rig",
    id,
    links: [
      {
        id: ROOT,
        mass: AutoMoviePhysicsLinkInertia.combine({ parts: [] }),
        solids: [],
      },
    ],
    sites,
    materials: clothMaterials(loose),
    ...(loose.length === 0 ? {} : { loose }),
  };
  return rigAnswer(rig, errors, rigLosses(losses));
}

/** The link in whose frame the cloths rest. */
const ROOT: string = "root";
