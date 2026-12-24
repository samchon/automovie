
import { radius as conicRadius } from "../../conic/engineViewConic/radius";
import { validate } from "./validate";
import type { IAutoMovieLoftPhaseSource } from "../../../geometry/loft/IAutoMovieLoftPhaseSource";

/** Read the native section's second-order phase jet at a station. */
export function jet(
  at: IAutoMovieLoftPhaseSource.IStation,
  phi: number,
): number[][] {
  validate(at);
  const cosine: number = Math.cos(phi);
  const sine: number = Math.sin(phi);
  const rows: number[][] = Array.from({ length: 3 }, (): number[] =>
    new Array<number>(6).fill(0),
  );
  for (let i: number = 0; i < at.source.curves.length; i++) {
    const radius: readonly number[] = conicRadius(at.source.curves[i]!, phi);
    const r: number = radius[0]!;
    const first: number = radius[1]!;
    const second: number = radius[2]!;
    const native: number[] = [
      r * cosine,
      r * sine,
      first * cosine - r * sine,
      first * sine + r * cosine,
      (second - r) * cosine - 2 * first * sine,
      (second - r) * sine + 2 * first * cosine,
    ];
    for (let order: number = 0; order < 3; order++)
      for (let k: number = 0; k < 6; k++)
        rows[order]![k] =
          rows[order]![k]! + at.weights[order]![i]! * native[k]!;
  }
  return rows;
}
