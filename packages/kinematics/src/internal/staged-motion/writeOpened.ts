import type {
  IAutoMovieResolvedBody,
  IAutoMovieStagedBody,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import type { ReportFinding } from "./ReportFinding";
import { pointsAt } from "./pointsAt";

/**
 * Give a body its closed loops of joints that let go, in the order of their seconds.
 *
 * One that names no coupling of the rig is told and left out.
 */
export function writeOpened(
  { id, rig }: IAutoMovieResolvedBody,
  number: number,
  opened: readonly AutoMovieKinematicsMotionWriting.IOpened[],
  report: ReportFinding,
): Pick<IAutoMovieStagedBody, "opened"> {
  const count: number = rig.couplings.length;
  const own: readonly IAutoMovieStagedBody.IOpened[] = opened
    .filter(({ body, coupling }) => {
      if (body !== number) return false;
      if (pointsAt(coupling, count)) return true;
      report({
        kind: "reference",
        segments: ["bodies", number, "opened"],
        value: coupling,
        expected: `The number of one of ${count} couplings of ${id}`,
        reason: `${id} has no coupling with the number ${coupling}, so nothing lets go there.`,
        fix: "Name a coupling that the rig has.",
      });
      return false;
    })
    .map(({ coupling, second }) => ({ coupling, second }))
    .sort((a, b) => a.second - b.second);
  return own.length === 0 ? {} : { opened: own };
}
