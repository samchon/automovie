import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieRig,
} from "@automovie/interface";

import type { IReadingReport } from "./IReadingReport";
import type { IRigLaws } from "./IRigLaws";
import type { IRigLayout } from "./IRigLayout";
import type { IRigNames } from "./IRigNames";
import { checkRigChannels } from "./checkRigChannels";
import { checkRigJoints } from "./checkRigJoints";
import { layRigOut } from "./layRigOut";
import { narrowCoordinate } from "./narrowCoordinate";
import { numberRigNames } from "./numberRigNames";
import { orderRigLinks } from "./orderRigLinks";
import { readRigCouplings } from "./readRigCouplings";
import { readRigShares } from "./readRigShares";

/**
 * Read the links, joints, channels, couplings and shares of a rig, and tell every fault in them.
 *
 * Whoever draws the rig and whoever moves it reads it here, so both hear the same faults. The
 * masses, solids, sites and the rest of a rig are read by the one who needs them.
 */
export function readRigLaws(
  rig: IAutoMovieRig,
  report: IReadingReport,
): IRigLaws {
  const names: IRigNames = numberRigNames(rig, report);
  const layout: IRigLayout = layRigOut(
    rig,
    names,
    orderRigLinks(rig, names, report),
  );
  const narrowed: readonly number[] = checkRigJoints(layout, report);
  checkRigChannels(layout, report);
  const { coordinates, freedoms }: IRigLayout = layout;
  return {
    layout,
    coordinates: coordinates.map(
      (coordinate, number: number): IAutoMovieResolvedCoordinate =>
        narrowCoordinate(coordinate, freedoms[number], narrowed[number] ?? -1),
    ),
    couplings: readRigCouplings(layout, report),
    shares: readRigShares(layout, report),
  };
}
