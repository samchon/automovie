import { AutoMovieGeometryRigReadingOperations } from "@automovie/geometry";
import type {
  IAutoMovieRigLink,
  IAutoMovieRigLoose,
  IAutoMovieRigLooseCord,
  IAutoMovieRigSite,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import { AutoMoviePhysicsFluidDrag } from "@automovie/physics";

import type { IMadeRig } from "./IMadeRig";
import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import { assumedBorders } from "./assumedBorders";
import { coupledJoints } from "./coupledJoints";
import { errorsOf } from "./errorsOf";
import { layHomes } from "./layHomes";
import { layStated } from "./layStated";
import { limpHolds } from "./limpHolds";
import { linkParts } from "./linkParts";
import { modelCords } from "./modelCords";
import { modelLeaves } from "./modelLeaves";
import { modelLinks } from "./modelLinks";
import { modelLosses } from "./modelLosses";
import { modelMaterials } from "./modelMaterials";
import { modelSheets } from "./modelSheets";
import { modelSites } from "./modelSites";
import { modelSprings } from "./modelSprings";
import { modelStrengths } from "./modelStrengths";
import { modelWheels } from "./modelWheels";
import { ownSurface } from "./ownSurface";
import { partCords } from "./partCords";
import { placeEnds } from "./placeEnds";
import { rigAnswer } from "./rigAnswer";
import { siteId } from "./siteId";
import { siteNames } from "./siteNames";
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
  const model = AutoMovieGeometryRigReadingOperations.modelTree(
    whole,
    coupledJoints(whole),
  );
  const tree: IModelTree = {
    ...model,
    sitesByName: siteNames(model.frames.keys(), whole.affordances.map(({ id }) => id)),
  };
  const report: IRigFinding[] = [];
  const contacts: readonly IAutoMovieRigSite[] = modelSites(
    whole,
    tree,
    report,
  );
  const taken: Set<string> = new Set(tree.frames.keys());
  for (let i: number = 0; i < contacts.length; ++i) taken.add(contacts[i]!.id);
  const statedSites = whole.statedRig?.sites;
  if (statedSites !== undefined) {
    for (let i: number = 0; i < statedSites.length; ++i) taken.add(statedSites[i]!.id);
  }
  const riding: ReadonlyMap<string, readonly string[]> = linkParts(whole, tree);
  const sheets = modelSheets(whole, tree, riding, contacts, taken, report);
  const ropes = partCords(whole, tree, sheets.sites, taken, report);
  const limp: ReadonlySet<string> = new Set([...sheets.parts, ...ropes.parts]);
  const cords: readonly IAutoMovieRigLooseCord[] = modelCords(
    whole,
    tree,
    riding,
    ropes.sites,
    limp,
    taken,
    report,
  );
  // From here on a link has only the parts that are rigid with it.
  const source: IModelSource = withoutParts(whole, tree, limp);
  const bare: readonly IAutoMovieRigLink[] = modelLeaves(
    source,
    tree,
    AutoMoviePhysicsFluidDrag.normalizeLinks({
      drag: source.drag,
      report: (finding) => report.push(finding),
      links: modelLinks(
        source,
        tree,
        source === whole ? riding : linkParts(source, tree),
      ),
      frames: tree.frames,
    }),
    report,
  );
  report.push(...limpHolds(whole, limp), ...modelLosses(whole, bare));
  const wheels = modelWheels(source, tree, bare, report);
  const springs = modelSprings(source, tree, bare, report);
  const sites: readonly IAutoMovieRigSite[] = [...ropes.sites, ...wheels.sites];
  const loose: readonly IAutoMovieRigLoose[] = [
    ...springs.loose,
    ...sheets.loose,
    ...ropes.loose,
    ...cords,
  ];
  const rig = AutoMovieGeometryRigReadingOperations.chartSymmetries(
    source,
    layStated(
      {
        type: "rig",
        id: source.id,
        links: wheels.links,
        joints: layHomes(modelStrengths(source, springs.joints, report), source.homes),
        couplings: [],
        sites,
        ends: [],
        materials: modelMaterials(source, wheels.links, loose, sites, report),
        ...(loose.length === 0 ? {} : { loose }),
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
