import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import type { IRigLayout } from "./IRigLayout";
import type { IRigNames } from "./IRigNames";
import { answerReading } from "./answerReading";
import { checkRigChannels } from "./checkRigChannels";
import { checkRigComfort } from "./checkRigComfort";
import { checkRigJoints } from "./checkRigJoints";
import { checkRigLandmarks } from "./checkRigLandmarks";
import { checkRigLinks } from "./checkRigLinks";
import { checkRigLoose } from "./checkRigLoose";
import { checkRigMaterials } from "./checkRigMaterials";
import { checkRigRelations } from "./checkRigRelations";
import { checkRigSounds } from "./checkRigSounds";
import { digestRig } from "./digestRig";
import { layRigOut } from "./layRigOut";
import { listRigRemedies } from "./listRigRemedies";
import { numberRigNames } from "./numberRigNames";
import { openReport } from "./openReport";
import { orderRigLinks } from "./orderRigLinks";
import { placeLooseSites } from "./placeLooseSites";
import { readMended } from "./readMended";
import { readRigCarriers } from "./readRigCarriers";
import { readRigCouplings } from "./readRigCouplings";
import { readRigEnds } from "./readRigEnds";
import { readRigShares } from "./readRigShares";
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

/** Write a rig with numbers in place of names, without what cannot be read. `null` when no link is left. */
export function admitRig(
  rig: IAutoMovieRig,
): IAutoMovieStagingResult<IAutoMovieResolvedRig, IAutoMovieResolvedRig | null> {
  const { value, errors, warnings } = readMended(rig, {
    read: readRig,
    isLeft: ({ links }): boolean => links.length > 0,
    propose: listRigRemedies,
    order: PARTS,
  });
  return answerReading(value, errors, warnings);
}

/** One reading. Its value counts only when the report has no error. */
interface IRead {
  readonly report: IReadingReport;
  readonly value: IAutoMovieResolvedRig;
}

/** Test a whole rig as it stands and write it with numbers in place of names. */
function readRig(rig: IAutoMovieRig): IRead {
  const report: IReadingReport = openReport(
    "AutoMovieKinematicsRigAdmission.admit",
  );
  const names: IRigNames = numberRigNames(rig, report);
  const layout: IRigLayout = layRigOut(
    rig,
    names,
    orderRigLinks(rig, names, report),
  );
  checkRigLinks(layout, report);
  const narrowed: readonly number[] = checkRigJoints(layout, report);
  checkRigComfort(layout, report);
  checkRigChannels(layout, report);
  const couplings: readonly IAutoMovieResolvedRig.ICoupling[] = readRigCouplings(
    layout,
    report,
  );
  const shares: readonly IAutoMovieResolvedRig.IShare[] = readRigShares(
    layout,
    report,
  );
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
    coordinates: layout.coordinates.map(
      (coordinate, number: number): IAutoMovieResolvedCoordinate => {
        const other: number = narrowed[number] ?? -1;
        const rows = layout.freedoms[number]?.rangeBy?.rows;
        return other < 0 || rows === undefined
          ? coordinate
          : {
              ...coordinate,
              by: {
                coordinate: other,
                rows: Float64Array.from(
                  rows.flatMap(({ at, least, most }): readonly number[] => [
                    at,
                    least,
                    most,
                  ]),
                ),
              },
            };
      },
    ),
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
