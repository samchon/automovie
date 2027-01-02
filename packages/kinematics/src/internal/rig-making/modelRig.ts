import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigLink,
  IAutoMovieRigSite,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMadeRig } from "./IMadeRig";
import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import { assumedBorders } from "./assumedBorders";
import { coupledJoints } from "./coupledJoints";
import { errorsOf } from "./errorsOf";
import { layHomes } from "./layHomes";
import { layStated } from "./layStated";
import { linkParts } from "./linkParts";
import { modelLinks } from "./modelLinks";
import { modelLosses } from "./modelLosses";
import { modelMaterials } from "./modelMaterials";
import { modelSites } from "./modelSites";
import { modelStrengths } from "./modelStrengths";
import { modelWheels } from "./modelWheels";
import { ownSurface } from "./ownSurface";
import { placeEnds } from "./placeEnds";
import { rigAnswer } from "./rigAnswer";
import { siteId } from "./siteId";
import { siteNames } from "./siteNames";

/**
 * Make the pure kinematic rig of a model from its geometric products.
 *
 * Assembles links (with `mass: null`), joints, solids, sites, rolling bands, materials,
 * symmetries, and stated rig extensions without computing mass, inertia, fluid drag,
 * cord/sheet mechanics, or elastic beam springs.
 */
export function modelRig(
  products: IModelSource,
): IAutoMovieStagingResult<IMadeRig, IMadeRig> {
  const source: IModelSource = ownSurface(products);
  const model = AutoMovieGeometryRigReadingOperations.modelTree(
    source,
    coupledJoints(source),
  );
  const tree: IModelTree = {
    ...model,
    sitesByName: siteNames(model.frames.keys(), source.affordances.map(({ id }) => id)),
  };
  const report: IRigFinding[] = [];
  const contacts: readonly IAutoMovieRigSite[] = modelSites(
    source,
    tree,
    report,
  );
  const riding: ReadonlyMap<string, readonly string[]> = linkParts(source, tree);
  const bare: readonly IAutoMovieRigLink[] = modelLinks(source, tree, riding);
  report.push(...modelLosses(source, bare));
  const wheels = modelWheels(source, tree, bare, report);
  const sites: readonly IAutoMovieRigSite[] = [...contacts, ...wheels.sites];
  const rig = AutoMovieGeometryRigReadingOperations.chartSymmetries(
    source,
    layStated(
      {
        type: "rig",
        id: source.id,
        links: wheels.links,
        joints: layHomes(modelStrengths(source, tree.joints, report), source.homes),
        couplings: [],
        sites,
        ends: [],
        materials: modelMaterials(source, wheels.links, [], sites, report),
      },
      source.statedRig,
      report,
    ),
  );
  // The declaration can state a range that the joint itself has not.
  report.push(...assumedBorders(rig.joints ?? []));
  // A contact sharing its name with a link receives its own site id.
  const placed: IAutoMovieStagingResult<IMadeRig, IMadeRig> = placeEnds(rig.restPairs ? {
    ...rig,
    restPairs: rig.restPairs.map(({ from, to }) => ({
      from: siteId(tree, from), to: siteId(tree, to),
    })),
  } : rig);
  const errors: IRigFinding[] = [];
  const warnings: IRigFinding[] = [];
  for (let i: number = 0; i < report.length; ++i) {
    const finding: IRigFinding = report[i]!;
    (finding.severity === "error" ? errors : warnings).push(finding);
  }
  const placedErrors = errorsOf(placed);
  for (let i: number = 0; i < placedErrors.length; ++i) errors.push(placedErrors[i]!);
  if (placed.warnings !== undefined) {
    for (let i: number = 0; i < placed.warnings.length; ++i) warnings.push(placed.warnings[i]!);
  }
  return rigAnswer(placed.value, errors, warnings);
}
