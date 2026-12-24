import type {
  IAutoMovieGarmentCut,
  IAutoMovieRigLooseSheet,
  IAutoMovieRigSite,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IGarmentCloth } from "./IGarmentCloth";
import type { ILaidPieces } from "./ILaidPieces";
import type { IMadeRig } from "./IMadeRig";
import type { IRigFinding } from "./IRigFinding";
import { OTHER_CLOTH } from "./OTHER_CLOTH";
import { assumedCloth } from "./assumedCloth";
import { clothMaterials } from "./clothMaterials";
import { garmentSheet } from "./garmentSheet";
import { garmentSites } from "./garmentSites";
import { layPieces } from "./layPieces";
import { linkMass } from "./linkMass";
import { looseId } from "./looseId";
import { rigAnswer } from "./rigAnswer";
import { rigFinding } from "./rigFinding";
import { rigLosses } from "./rigLosses";
import { sewnPoints } from "./sewnPoints";

/**
 * Make the rig of a garment that nobody wears: one loose sheet that lies folded together, its
 * closures open.
 *
 * Its flat pieces are its shape without strain, and what is sewn is one point. So the rig states no
 * hold for a seam. Weight and touch make the shape in which it lies, hangs or is taken up. A
 * seam that rigid pieces cannot bring together begins stretched and pulls itself shut, and a warning
 * says how far. A site is called `<garment>/<site>`, as in a dressing.
 *
 * @returns No rig where the garment states no density, since its pieces are then not sewn.
 */
export function garmentRig(
  id: string,
  cut: IAutoMovieGarmentCut,
): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> {
  const { density, fabric, topology } = cut;
  if (topology === null || density === null)
    return { success: false, value: null, errors: [rigFinding({
      kind: "missing",
      segments: ["density"],
      value: id,
      expected: "A garment that is sewn",
      reason: `The garment "${id}" states no density, so its pieces are not sewn and have no mass.`,
      fix: "State the density of the garment.",
    })] };
  const cloth: IGarmentCloth = fabric ?? assumedCloth(density);
  const laid: ILaidPieces = layPieces(topology, cloth.thickness);
  const points: readonly number[] = sewnPoints(topology, []);
  const sheet: IAutoMovieRigLooseSheet = garmentSheet(
    cut,
    topology,
    cloth,
    laid.positions,
    looseId(id, new Set([ROOT])),
    points,
    [],
  );
  const sites: readonly IAutoMovieRigSite[] = garmentSites(
    id,
    topology.sites ?? [],
    sheet,
    points,
  );
  const losses: [name: string, reason: string][] = [];
  if (topology.folds?.length)
    losses.push([id, "A pressed fold has no angle of its own, so it opens until the cloth is flat."]);
  if (sites.length < (topology.sites ?? []).length)
    losses.push([id, "A site whose cloth is folded to nothing has no frame and is left out."]);
  if (sheet.panels?.some((run) => run.material !== undefined))
    losses.push([id, OTHER_CLOTH]);
  const warnings: IRigFinding[] = [
    ...(fabric !== undefined ? [] : [rigFinding({
      kind: "missing",
      severity: "warning",
      segments: ["density"],
      value: density,
      expected: "The thickness and the stiffness of the cloth",
      reason: `The garment "${id}" states only how heavy its cloth is. It is taken as a plain woven one that does not stretch, ` +
        `${(1000 * cloth.thickness).toFixed(2)} mm thick, and that bends under its own weight over 2 cm.`,
      fix: "State the fabric of the garment, or name a dressing with one, where the cloth matters.",
    })]),
    ...rigLosses(losses),
  ];
  // Pieces that lie on each other are apart by the thickness anyway.
  if (laid.gap.distance > cloth.thickness)
    warnings.push(rigFinding({
      kind: "missed",
      severity: "warning",
      segments: ["seams"],
      value: laid.gap.distance,
      expected: "Seams that are shut when it begins",
      reason: `Flat pieces do not close every seam. The widest one, at the piece "${laid.gap.piece}", begins ` +
        `${(100 * laid.gap.distance).toFixed(1)} cm apart and pulls itself shut.`,
      fix: "Let it come to rest before it is seen, with a start that is settled.",
    }));
  const rig: IMadeRig = {
    type: "rig",
    id,
    links: [{ id: ROOT, mass: linkMass([]), solids: [] }],
    sites,
    materials: clothMaterials([sheet]),
    loose: [sheet],
  };
  return rigAnswer(rig, [], warnings);
}

/** The link in whose frame the cloth lies. */
const ROOT: string = "root";
