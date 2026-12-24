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
import { chartSymmetries } from "./chartSymmetries";
import { coupledJoints } from "./coupledJoints";
import { errorsOf } from "./errorsOf";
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
import { modelStrengths } from "./modelStrengths";
import { modelTree } from "./modelTree";
import { modelWheels } from "./modelWheels";
import { ownSurface } from "./ownSurface";
import { partCords } from "./partCords";
import { placeEnds } from "./placeEnds";
import { rigAnswer } from "./rigAnswer";
import { withoutParts } from "./withoutParts";

/**
 * Make the rig of a model from its products.
 *
 * Each part of the rig is made although another one failed. One answer holds the best rig
 * and every fault of the declaration.
 */
export function modelRig(
  products: IModelSource,
): IAutoMovieStagingResult<IMadeRig, IMadeRig> {
  const whole: IModelSource = ownSurface(products);
  const tree: IModelTree = modelTree(whole, coupledJoints(whole));
  const report: IRigFinding[] = [...assumedBorders(tree.joints)];
  const contacts: readonly IAutoMovieRigSite[] = modelSites(
    whole,
    tree,
    report,
  );
  const taken: ReadonlySet<string> = new Set([
    ...tree.frames.keys(),
    ...contacts.map((site) => site.id),
    ...(whole.entity?.effectors ?? []).map((effector) => effector.id),
  ]);
  const sheets = modelSheets(whole, tree, contacts, taken, report);
  const ropes = partCords(whole, tree, sheets.sites, taken, report);
  const limp: ReadonlySet<string> = new Set([...sheets.parts, ...ropes.parts]);
  const cords: readonly IAutoMovieRigLooseCord[] = modelCords(
    whole,
    tree,
    ropes.sites,
    limp,
    taken,
    report,
  );
  // From here on a link has only the parts that are rigid with it.
  const source: IModelSource = withoutParts(whole, tree, limp);
  const bare: readonly IAutoMovieRigLink[] = modelFlow(
    source,
    modelLinks(source, tree),
    tree,
  );
  report.push(...modelLosses(whole, bare));
  const reach = modelEnds(
    source,
    tree,
    bare,
    new Set(contacts.map((site) => site.id)),
    report,
  );
  const wheels = modelWheels(source, tree, bare, report);
  const springs = modelSprings(source, tree, bare, report);
  const sites: readonly IAutoMovieRigSite[] = [
    ...ropes.sites,
    ...reach.sites,
    ...wheels.sites,
  ];
  const loose: readonly IAutoMovieRigLoose[] = [
    ...springs.loose,
    ...sheets.loose,
    ...ropes.loose,
    ...cords,
  ];
  const rig = chartSymmetries(
    source,
    layStated(
      {
        type: "rig",
        id: source.id,
        links: wheels.links,
        joints: modelStrengths(source, springs.joints, report),
        couplings: modelCouplings(source, tree, report),
        sites,
        ends: reach.ends,
        materials: modelMaterials(source, wheels.links, loose, sites),
        ...(loose.length === 0 ? {} : { loose }),
      },
      source.statedRig,
      report,
    ),
  );
  const placed: IAutoMovieStagingResult<IMadeRig, IMadeRig> = placeEnds(rig);
  return rigAnswer(
    placed.value,
    [
      ...report.filter((finding) => finding.severity === "error"),
      ...errorsOf(placed),
    ],
    [
      ...report.filter((finding) => finding.severity === "warning"),
      ...(placed.warnings ?? []),
    ],
  );
}
