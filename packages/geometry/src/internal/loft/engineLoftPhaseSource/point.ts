
import { radius as conicRadius } from "../../conic/engineViewConic/radius";
import { radiusValue } from "../../conic/engineViewConic/radiusValue";
import { validate } from "./validate";
import type { IAutoMovieLoftPhaseSource } from "../../../geometry/loft/IAutoMovieLoftPhaseSource";

/** Read the native section's in-plane point at a phase. */
export function point(
  at: IAutoMovieLoftPhaseSource.IStation,
  phi: number,
): [number, number] {
  validate(at);
  let radius: number = 0;
  for (let i: number = 0; i < at.source.curves.length; i++) {
    const weight: number = at.weights[0]![i]!;
    if (weight !== 0) {
      const r: number | null = radiusValue(at.source.curves[i]!, phi);
      radius +=
        weight * (r === null ? conicRadius(at.source.curves[i]!, phi)[0] : r);
    }
  }
  return [radius * Math.cos(phi), radius * Math.sin(phi)];
}
