import type { IAutoMovieRigLink, IAutoMovieRigSite, IAutoMovieStagingResult } from "@automovie/interface";

import type { IMadeRig } from "./IMadeRig";
import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import { layStated } from "./layStated";
import { modelCouplings } from "./modelCouplings";
import { modelEnds } from "./modelEnds";
import { modelFlow } from "./modelFlow";
import { modelLinks } from "./modelLinks";
import { modelLosses } from "./modelLosses";
import { modelMaterials } from "./modelMaterials";
import { modelSites } from "./modelSites";
import { modelSprings } from "./modelSprings";
import { modelTree } from "./modelTree";
import { modelWheels } from "./modelWheels";
import { ownFriction } from "./ownFriction";
import { placeEnds } from "./placeEnds";

/**
 * Make the rig of a model from its products.
 *
 * Each part of the rig is made although another one failed, so that one answer holds
 * every fault of the declaration.
 */
export function modelRig(products: IModelSource): IAutoMovieStagingResult<IMadeRig> {
  const source: IModelSource = ownFriction(products);
  const tree: IModelTree = modelTree(source);
  const bare: readonly IAutoMovieRigLink[] = modelFlow(source, modelLinks(source, tree));
  const report: IRigFinding[] = [...modelLosses(source, bare)];
  const contacts: readonly IAutoMovieRigSite[] = modelSites(source, tree);
  const reach = modelEnds(source, tree, bare, new Set(contacts.map((site) => site.id)));
  const wheels = modelWheels(source, tree, bare, report);
  const springs = modelSprings(source, tree, bare, report);
  const sites: readonly IAutoMovieRigSite[] = [...contacts, ...reach.sites, ...wheels.sites];
  const rig = layStated(
    {
      type: "rig",
      id: source.id,
      links: wheels.links,
      joints: springs.joints,
      couplings: [...tree.couplings, ...modelCouplings(source, tree, report), ...wheels.couplings],
      sites,
      ends: reach.ends,
      materials: modelMaterials(source, wheels.links, sites, report),
      ...(springs.loose.length === 0 ? {} : { loose: springs.loose }),
    },
    source.statedRig,
    report,
  );
  const placed: IAutoMovieStagingResult<IMadeRig> = placeEnds(rig);
  const errors: readonly IRigFinding[] = [
    ...report.filter((finding) => finding.severity === "error"),
    ...(placed.success ? [] : placed.errors),
  ];
  const warnings: readonly IRigFinding[] = report.filter((finding) => finding.severity === "warning");
  if (!placed.success || errors.length > 0) return { success: false, value: null, errors, warnings };
  return { success: true, value: placed.value, warnings };
}
