import type {
  AutoMovieStagingFindingKind,
  IAutoMovieCompilerRegistry,
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedRig,
  IAutoMovieRigRange,
} from "@automovie/interface";

import type { AutoMovieKinematicsRigAsking } from "../../services/AutoMovieKinematicsRigAsking";
import { coordinateName } from "../least-work/coordinateName";
import { refuseAsking } from "./refuseAsking";

/**
 * Narrow the ranges of a rig's coordinates by those of a request.
 *
 * @param errors Receives every range that has no value, or none that the rig allows.
 */
export function narrowRanges(
  rig: IAutoMovieResolvedRig,
  within: readonly AutoMovieKinematicsRigAsking.IWithin[],
  errors: IAutoMovieCompilerRegistry.IRelative<AutoMovieStagingFindingKind>[],
): readonly IAutoMovieRigRange[] {
  const ranges: IAutoMovieRigRange[] = rig.coordinates.map(({ least, most }) => ({ least, most }));
  for (const [index, { coordinate, range }] of within.entries()) {
    const own: IAutoMovieResolvedCoordinate | undefined = rig.coordinates[coordinate];
    if (own === undefined) {
      errors.push(refuseAsking(["within", index, "coordinate"], {
        kind: "reference", value: coordinate, expected: `The number of one of the ${rig.coordinates.length} coordinates`,
        reason: `The rig ${rig.rig.id} has no coordinate ${coordinate}.`,
        fix: "Name a coordinate of the rig by its number.",
      }));
      continue;
    }
    const least: number = Math.max(ranges[coordinate]!.least, range.least);
    const most: number = Math.min(ranges[coordinate]!.most, range.most);
    if (least <= most) ranges[coordinate] = { least, most };
    else errors.push(refuseAsking(["within", index, "range"], {
      kind: "range", value: [range.least, range.most], expected: `A range that meets that from ${ranges[coordinate]!.least} to ${ranges[coordinate]!.most}`,
      reason: `"${coordinateName(rig, coordinate)}" takes no value from ${range.least} to ${range.most}.`,
      fix: "State a least and a greatest value within the range of the coordinate.",
    }));
  }
  return ranges;
}
