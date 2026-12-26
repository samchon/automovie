import type { IAutoMovieViewConic } from "../../../geometry/loft/IAutoMovieViewConic";
import type { Selection } from "./Selection";

/** Select the branch with signed small-distance arithmetic. */
export function selectPiece(
  curve: IAutoMovieViewConic.ICurve,
  phi: number,
): Selection | null {
  if (curve.failure !== null || !Number.isFinite(phi)) return null;
  const turn: number = 2 * Math.PI;
  const quarter: number = Math.PI / 2;
  const remainder: number = phi % turn;
  const index: number = Math.min(3, Math.floor(Math.abs(remainder) / quarter));
  const distance: number = Math.abs(remainder) - index * quarter;
  const reflected: boolean = remainder < 0 && distance !== 0;
  const q: number = reflected
    ? 3 - index
    : remainder < 0
      ? (4 - index) % 4
      : index;
  const local: number = reflected ? quarter - distance : distance;
  const toEnd: number = reflected ? distance : quarter - local;
  const arc: IAutoMovieViewConic.IQuarter = curve.quarters[q]!;
  const kind: IAutoMovieViewConic.IRay["kind"] =
    local !== 0 && arc.start !== null && local < arc.start.angle
      ? "start"
      : local !== 0 && arc.end !== null && toEnd < arc.end.angle
        ? "end"
        : "conic";
  return { q, local, toEnd, arc, kind };
}
