import type {
  IAutoMovieGarmentTopology,
  IAutoMovieModelProducts,
  IAutoMovieRigLooseSheet,
  IAutoMovieRigSite,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMadeRig } from "./IMadeRig";
import type { IRigFinding } from "./IRigFinding";
import { garmentSheet } from "./garmentSheet";
import { garmentSites } from "./garmentSites";
import { linkMass } from "./linkMass";
import { looseId } from "./looseId";
import { rigAnswer } from "./rigAnswer";
import { rigFinding } from "./rigFinding";
import { rigLosses } from "./rigLosses";

/** The link in whose frame the cloths rest. */
const ROOT: string = "root";

/**
 * Make the rig of a dressing: one loose sheet for each layer, where it lies on the neutral
 * wearer.
 *
 * Nothing holds the sheets, and the one link has no matter. A staging puts the wearer into
 * them. A layer lies over all layers inside of it. A site of a garment follows the
 * particles that carry it and is called `<layer>/<site>`. A layer that is not sewn has no
 * mass and is left out with an error.
 *
 * @param layers The fitted layers, the innermost first.
 */
export function dressingRig(id: string, layers: readonly IAutoMovieModelProducts.ILayer[]): IAutoMovieStagingResult<IMadeRig, IMadeRig> {
  const errors: IRigFinding[] = [];
  const losses: [name: string, reason: string][] = [];
  const taken: ReadonlySet<string> = new Set([ROOT]);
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
    losses.push([layer.id, "Cloth counts as unstrained in the place in which it was fitted, so what the fitting stretched and bent pulls no more."]);
    if (topology.plies?.some((count) => count !== 1)) losses.push([layer.id, "Cloth of several plies is as thick and as stiff as one."]);
    if (topology.folds?.length) losses.push([layer.id, "A pressed fold rests at the angle at which the garment was fitted."]);
    if (topology.overlays?.length) losses.push([layer.id, "A piece that is sewn onto another one is not fast to it."]);
    if (layer.support.fastened?.length) losses.push([layer.id, "A closure that is shut does not hold its two sides together."]);
    const sheet: IAutoMovieRigLooseSheet = garmentSheet(layer, topology, looseId(layer.id, taken), loose.map((one) => one.id));
    const drawn: readonly IAutoMovieGarmentTopology.ISite[] = topology.sites ?? [];
    const placed: readonly IAutoMovieRigSite[] = garmentSites(layer.id, drawn, sheet);
    if (placed.length < drawn.length) losses.push([layer.id, "A site whose cloth is folded to nothing has no frame and is left out."]);
    loose.push(sheet);
    sites.push(...placed);
  }
  const rig: IMadeRig = {
    type: "rig",
    id,
    links: [{ id: ROOT, mass: linkMass([]), solids: [] }],
    sites,
    materials: [...new Set(loose.map((sheet) => sheet.material))].map((material) => ({ id: material })),
    ...(loose.length === 0 ? {} : { loose }),
  };
  return rigAnswer(rig, errors, rigLosses(losses));
}
