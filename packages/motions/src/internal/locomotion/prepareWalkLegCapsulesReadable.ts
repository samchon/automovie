import type {
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieVector3,
} from "@automovie/interface";

import { reference as autoMovieMotionHumanAuditTangleModelReference } from "../body-kinematics/auto-movie-motion-human-audit-tangle-model/reference";
import type { IWalkLegCapsulesReadable } from "./IWalkLegCapsulesReadable";

/**
 * The probes of segment `i` the audit reads in segment `j`: those with a
 * bounded reference depth, and their reference depths.
 */
export function prepareWalkLegCapsulesReadable(
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  i: number,
  j: number,
): IWalkLegCapsulesReadable {
  const reference: Float64Array =
    autoMovieMotionHumanAuditTangleModelReference(m, i, j);
  const out: IWalkLegCapsulesReadable = {
    probes: [],
    references: [],
    surface: false,
  };
  m.parts[i]!.probes.forEach((probe: IAutoMovieVector3, k: number): void => {
    const depth: number = reference[k]!;
    if (depth === Infinity) return;
    out.probes.push(probe);
    out.references.push(depth);
    if (k < m.parts[i]!.surface) out.surface = true;
  });
  return out;
}
