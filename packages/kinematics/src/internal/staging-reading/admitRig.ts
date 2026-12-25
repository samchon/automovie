import { AutoMovieGeometryRigReadingOperations as Reading } from "@automovie/geometry";
import type {
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { answerReading } from "./answerReading";
import { checkRigComfort } from "./checkRigComfort";
import { checkRigLandmarks } from "./checkRigLandmarks";
import { checkRigLinks } from "./checkRigLinks";
import { checkRigLoose } from "./checkRigLoose";
import { checkRigMaterials } from "./checkRigMaterials";
import { checkRigRelations } from "./checkRigRelations";
import { checkRigSounds } from "./checkRigSounds";
import { digestRig } from "./digestRig";
import { leaveFollowers } from "./leaveFollowers";
import { listRigRemedies } from "./listRigRemedies";
import { placeLooseSites } from "./placeLooseSites";
import { readMended } from "./readMended";
import { readRigCarriers } from "./readRigCarriers";
import { readRigEnds } from "./readRigEnds";
import { readRigSites } from "./readRigSites";
import { readRigSymmetries } from "./readRigSymmetries";

/** The parts of a rig in the order in which their findings are told. */
const PARTS: readonly string[] = [
  "links",
  "joints",
  "channels",
  "couplings",
  "shares",
  "sites",
  "ends",
  "carriers",
  "symmetries",
  "loose",
  "materials",
  "relations",
  "landmarks",
  "sounds",
  "habits",
];

/**
 * Write a rig with numbers in place of names, without what cannot be read. `null` when no link is left.
 *
 * @param keep Links and joints that stay although they only follow. Absent, all links stay.
 */
export function admitRig(
  rig: IAutoMovieRig,
  keep?: readonly string[],
): IAutoMovieStagingResult<IAutoMovieResolvedRig, IAutoMovieResolvedRig | null> {
  const { value, errors, warnings } = readMended(rig, {
    read: readRig,
    isLeft: ({ links }): boolean => links.length > 0,
    propose: listRigRemedies,
    order: PARTS,
  });
  const left: IAutoMovieResolvedRig | null = value && keep
    ? leaveFollowers(value, keep, (text) => {
        const shorter: IRead = readRig(text);
        return shorter.report.errors.length === 0 ? shorter.value : null;
      })
    : value;
  return answerReading(left, errors, warnings);
}

/** One reading. Its value counts only when the report has no error. */
interface IRead {
  readonly report: Reading.IReadingReport;
  readonly value: IAutoMovieResolvedRig;
}

/** Test a whole rig as it stands and write it with numbers in place of names. */
function readRig(rig: IAutoMovieRig): IRead {
  const report: Reading.IReadingReport = Reading.openReport(
    "AutoMovieKinematicsRigAdmission.admit",
  );
  const { layout, coordinates, couplings, shares }: Reading.IRigLaws = Reading.readRigLaws(rig, report);
  checkRigLinks(layout, report);
  checkRigComfort(layout, report);
  const sites: IAutoMovieResolvedRig["sites"] = readRigSites(layout, report);
  const ends: readonly IAutoMovieResolvedRig.IEnd[] = readRigEnds(
    layout,
    report,
  );
  const carriers: readonly IAutoMovieResolvedRig.ICarrier[] = readRigCarriers(
    layout,
    report,
  );
  const symmetries: readonly IAutoMovieResolvedRig.ISymmetry[] = readRigSymmetries(
    layout,
    report,
  );
  const loose: number = checkRigLoose(layout, report);
  checkRigMaterials(layout, report);
  checkRigRelations(layout, report);
  checkRigLandmarks(layout, report);
  checkRigSounds(layout, report);
  const refused: boolean = report.errors.length > 0;
  const masses: readonly (number | null)[] = rig.links.map(
    ({ mass }): number | null => mass && mass.mass,
  );
  const value: IAutoMovieResolvedRig = {
    rig,
    digest: refused ? "" : digestRig(rig),
    links: layout.links,
    coordinates,
    sites,
    shares,
    couplings,
    ends,
    carriers,
    symmetries,
    mass: masses.includes(null)
      ? null
      : masses.reduce(
          (total: number, mass: number | null): number => total + mass!,
          loose,
        ),
  };
  return {
    report,
    value: refused ? value : { ...value, sites: placeLooseSites(value, layout) },
  };
}
