import type { IAutoMovieConicHermite, IAutoMovieConicHermiteField } from "@automovie/interface";
import { AutoMovieEngineConicFieldJet } from "../../../geometry/AutoMovieEngineConicFieldJet";
import { AutoMovieEngineConicHermiteField } from "../../../geometry/AutoMovieEngineConicHermiteField";

import type { Located } from "./Located";

/**
 * Invert an angle on the patch, with its exact endpoint and residual policy.
 */
export function locateReading(
  patch: IAutoMovieConicHermite.IPatch,
  angle: number,
): Located | null {
  if (angle < 0 || angle > patch.angle) return null;

  const weightLogs: number[] = patch.weights.map(Math.log);

  if (angle === 0 || angle === patch.angle) {
    const position: "first" | "last" = angle === 0 ? "first" : "last";
    const reading: IAutoMovieConicHermiteField.IProjective<number> =
      AutoMovieEngineConicHermiteField.projective(
        AutoMovieEngineConicFieldJet.NUMBER,
        patch,
        weightLogs,
        null,
        position,
      );
    return { reading, clock: null, position };
  }
  const span: number =
    Math.log(Number.MAX_VALUE) -
    Math.log(Number.MIN_VALUE) +
    Math.max(...weightLogs.map(Math.abs));
  let lo: number = -span;
  let hi: number = span;
  const below: IAutoMovieConicHermiteField.IProjective<number> =
    AutoMovieEngineConicHermiteField.projective(
      AutoMovieEngineConicFieldJet.NUMBER,
      patch,
      weightLogs,
      lo,
    );
  const above: IAutoMovieConicHermiteField.IProjective<number> =
    AutoMovieEngineConicHermiteField.projective(
      AutoMovieEngineConicFieldJet.NUMBER,
      patch,
      weightLogs,
      hi,
    );
  if (
    Math.atan2(below.point[1], below.point[0]) > angle ||
    angle > Math.atan2(above.point[1], above.point[0])
  )
    return null;
  for (let i: number = 0; i < 64; i++) {
    const middle: number = (lo + hi) / 2;
    if (middle === lo || middle === hi) break;
    const reading: IAutoMovieConicHermiteField.IProjective<number> =
      AutoMovieEngineConicHermiteField.projective(
        AutoMovieEngineConicFieldJet.NUMBER,
        patch,
        weightLogs,
        middle,
      );
    if (Math.atan2(reading.point[1], reading.point[0]) < angle) lo = middle;
    else hi = middle;
  }
  const clock: number = (lo + hi) / 2;
  const reading: IAutoMovieConicHermiteField.IProjective<number> =
    AutoMovieEngineConicHermiteField.projective(
      AutoMovieEngineConicFieldJet.NUMBER,
      patch,
      weightLogs,
      clock,
    );
  const residual: number = Math.abs(
    Math.atan2(reading.point[1], reading.point[0]) - angle,
  );
  const floor: number =
    128 *
    Number.EPSILON *
    (1 + Math.abs(clock) + Math.max(...weightLogs.map(Math.abs))) *
    patch.angle;
  if (residual > floor) return null;

  return { reading, clock, position: "interior" };
}
