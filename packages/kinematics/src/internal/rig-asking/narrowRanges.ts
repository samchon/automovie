import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedRig,
  IAutoMovieRigRange,
} from "@automovie/interface";

import type { AutoMovieKinematicsRigAsking } from "../../services/AutoMovieKinematicsRigAsking";
import { coordinateName } from "../least-work/coordinateName";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { refuseAsking } from "./refuseAsking";

/**
 * Narrow the ranges of a rig's coordinates by those of a request.
 *
 * One that lies beside the range of the rig becomes the nearest value within it. One
 * without a value narrows nothing.
 *
 * @param errors Receives every range that has no value, or none that the rig allows.
 */
export function narrowRanges(
  rig: IAutoMovieResolvedRig,
  within: readonly AutoMovieKinematicsRigAsking.IWithin[],
  errors: StagedFinding[],
): readonly IAutoMovieRigRange[] {
  const ranges: IAutoMovieRigRange[] = rig.coordinates.map(
    ({ least, most }) => ({ least, most }),
  );
  for (const [index, { coordinate, range }] of within.entries()) {
    const own: IAutoMovieResolvedCoordinate | undefined = rig.coordinates[coordinate];
    if (own === undefined) {
      errors.push(
        refuseAsking(["within", index, "coordinate"], {
          kind: "reference",
          value: coordinate,
          expected: `The number of one of the ${rig.coordinates.length} coordinates`,
          reason: `The rig ${rig.rig.id} has no coordinate ${coordinate}.`,
          fix: "Name a coordinate of the rig by its number.",
        }),
      );
      continue;
    }
    const known: IAutoMovieRigRange = ranges[coordinate]!;
    const least: number = Math.max(known.least, range.least);
    const most: number = Math.min(known.most, range.most);
    if (least <= most) {
      ranges[coordinate] = { least, most };
      continue;
    }
    const nearest: number | null = range.least > known.most
      ? known.most
      : range.most < known.least
        ? known.least
        : null;
    if (range.least <= range.most && nearest !== null)
      ranges[coordinate] = { least: nearest, most: nearest };
    errors.push(refuseAsking(["within", index, "range"], {
      kind: "range", value: [range.least, range.most], expected: `A range that meets that from ${known.least} to ${known.most}`,
      reason: `"${coordinateName(rig, coordinate)}" takes no value from ${range.least} to ${range.most}. It is asked from ${ranges[coordinate]!.least} to ${ranges[coordinate]!.most}.`,
      fix: "State a least and a greatest value within the range of the coordinate.",
    }));
  }
  return ranges;
}
