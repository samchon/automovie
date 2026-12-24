import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import type { IRigNames } from "./IRigNames";
import { checkRigChannels } from "./checkRigChannels";
import { checkRigComfort } from "./checkRigComfort";
import { checkRigJoints } from "./checkRigJoints";
import { checkRigLandmarks } from "./checkRigLandmarks";
import { checkRigLinks } from "./checkRigLinks";
import { checkRigLoose } from "./checkRigLoose";
import { checkRigMaterials } from "./checkRigMaterials";
import { checkRigRelations } from "./checkRigRelations";
import { closeReport } from "./closeReport";
import { digestRig } from "./digestRig";
import { layRigOut } from "./layRigOut";
import { numberRigNames } from "./numberRigNames";
import { openReport } from "./openReport";
import { orderRigLinks } from "./orderRigLinks";
import { readRigCarriers } from "./readRigCarriers";
import { readRigCouplings } from "./readRigCouplings";
import { readRigEnds } from "./readRigEnds";
import { readRigShares } from "./readRigShares";
import { readRigSites } from "./readRigSites";
import { readRigSymmetries } from "./readRigSymmetries";

/** Test a whole rig and write it with numbers in place of names. */
export function admitRig(rig: IAutoMovieRig): IAutoMovieStagingResult<IAutoMovieResolvedRig> {
  const report: IReadingReport = openReport("AutoMovieKinematicsRigAdmission.admit");
  const names: IRigNames = numberRigNames(rig, report);
  const layout: IRigLayout = layRigOut(rig, names, orderRigLinks(rig, names, report));
  checkRigLinks(layout, report);
  const narrowed: readonly number[] = checkRigJoints(layout, report);
  checkRigComfort(layout, report);
  checkRigChannels(layout, report);
  const couplings: readonly IAutoMovieResolvedRig.ICoupling[] = readRigCouplings(layout, report);
  const shares: readonly IAutoMovieResolvedRig.IShare[] = readRigShares(layout, report);
  const sites: IAutoMovieResolvedRig["sites"] = readRigSites(layout, report);
  const ends: readonly IAutoMovieResolvedRig.IEnd[] = readRigEnds(layout, report);
  const carriers: readonly IAutoMovieResolvedRig.ICarrier[] = readRigCarriers(layout, report);
  const symmetries: readonly IAutoMovieResolvedRig.ISymmetry[] = readRigSymmetries(layout, report);
  const loose: number = checkRigLoose(layout, report);
  checkRigMaterials(layout, report);
  checkRigRelations(layout, report);
  checkRigLandmarks(layout, report);
  const refused: boolean = report.errors.length > 0;
  const masses: readonly (number | null)[] = rig.links.map(({ mass }): number | null => mass && mass.mass);
  return closeReport(report, {
    rig,
    digest: refused ? "" : digestRig(rig),
    links: layout.links,
    coordinates: layout.coordinates.map((coordinate, number: number): IAutoMovieResolvedCoordinate => {
      const other: number = narrowed[number] ?? -1;
      const rows = layout.freedoms[number]?.rangeBy?.rows;
      return other < 0 || rows === undefined
        ? coordinate
        : { ...coordinate, by: { coordinate: other, rows: Float64Array.from(rows.flatMap(({ at, least, most }): readonly number[] => [at, least, most])) } };
    }),
    sites, shares, couplings, ends, carriers, symmetries,
    mass: masses.includes(null) ? null : masses.reduce((total: number, mass: number | null): number => total + mass!, loose),
  });
}
