import type {
  IAutoMovieRigLink,
  IAutoMovieRigLoose,
  IAutoMovieRigLooseCord,
  IAutoMovieRigSite,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IMadeRig } from "./IMadeRig";
import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import { assumedBorders } from "./assumedBorders";
import { coupledJoints } from "./coupledJoints";
import { layStated } from "./layStated";
import { modelCords } from "./modelCords";
import { modelCouplings } from "./modelCouplings";
import { modelEnds } from "./modelEnds";
import { modelFlow } from "./modelFlow";
import { modelLinks } from "./modelLinks";
import { modelLosses } from "./modelLosses";
import { modelMaterials } from "./modelMaterials";
import { modelSheets } from "./modelSheets";
import { modelSites } from "./modelSites";
import { modelSprings } from "./modelSprings";
import { modelTree } from "./modelTree";
import { modelWheels } from "./modelWheels";
import { ownSurface } from "./ownSurface";
import { placeEnds } from "./placeEnds";
import { withoutParts } from "./withoutParts";

/**
 * Make the rig of a model from its products.
 *
 * Each part of the rig is made although another one failed, so that one answer holds
 * every fault of the declaration.
 */
export function modelRig(products: IModelSource): IAutoMovieStagingResult<IMadeRig> {
  const whole: IModelSource = ownSurface(products);
  const tree: IModelTree = modelTree(whole, coupledJoints(whole));
  const report: IRigFinding[] = [...assumedBorders(tree.joints)];
  const contacts: readonly IAutoMovieRigSite[] = modelSites(whole, tree);
  const taken: ReadonlySet<string> = new Set([
    ...tree.frames.keys(), ...contacts.map((site) => site.id), ...(whole.entity?.effectors ?? []).map((effector) => effector.id),
  ]);
  const sheets = modelSheets(whole, tree, contacts, taken, report);
  const cords: readonly IAutoMovieRigLooseCord[] = modelCords(whole, tree, sheets.sites, sheets.parts, taken, report);
  // From here on a link has only the parts that are rigid with it.
  const source: IModelSource = withoutParts(whole, tree, sheets.parts);
  const bare: readonly IAutoMovieRigLink[] = modelFlow(source, modelLinks(source, tree));
  report.push(...modelLosses(whole, bare));
  const reach = modelEnds(source, tree, bare, new Set(contacts.map((site) => site.id)), report);
  const wheels = modelWheels(source, tree, bare, report);
  const springs = modelSprings(source, tree, bare, report);
  const sites: readonly IAutoMovieRigSite[] = [...sheets.sites, ...reach.sites, ...wheels.sites];
  const loose: readonly IAutoMovieRigLoose[] = [...springs.loose, ...sheets.loose, ...cords];
  const rig = layStated(
    {
      type: "rig",
      id: source.id,
      links: wheels.links,
      joints: springs.joints,
      couplings: [...tree.couplings, ...modelCouplings(source, tree, report), ...wheels.couplings],
      sites,
      ends: reach.ends,
      materials: modelMaterials(source, wheels.links, loose, sites, report),
      ...(loose.length === 0 ? {} : { loose }),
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
