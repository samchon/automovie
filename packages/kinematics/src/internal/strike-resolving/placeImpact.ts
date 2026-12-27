import type { IAutoMovieResolvedStaging } from "@automovie/interface";
import type { AutoMoviePhysicsImpact } from "@automovie/physics";

import { placeFinding } from "../finding-placing/placeFinding";
import type { IPasses } from "../leg-solving/IPasses";

/** Translate local solver indices to the body or statement that supplied the row. */
export function placeImpact(
  staging: IAutoMovieResolvedStaging,
  request: AutoMoviePhysicsImpact.IProps,
  first: number,
  finding: IPasses.IFinding,
): IPasses.IFinding {
  const [list, index] = finding.segments;
  if (typeof index === "number" && list === "bodies")
    return { ...finding, segments: ["bodies", request.bodies[index]!.body] };
  const source = typeof index === "number" && (list === "touches" || list === "joins")
    ? request[list][index]!.statement
    : -1;
  return placeFinding(staging, source >= 0 ? source : first, {
    ...finding,
    segments: [],
  });
}
