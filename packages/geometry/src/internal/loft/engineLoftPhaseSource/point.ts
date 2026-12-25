import type { IAutoMovieLoftPhaseSource } from "../../../geometry/loft/IAutoMovieLoftPhaseSource";
import { radius as conicRadius } from "../../conic/engineViewConic/radius";
import { radiusValue } from "../../conic/engineViewConic/radiusValue";
import { validate } from "./validate";
import { cosBinary64, sinBinary64 } from "../../binary64/binary64Operations";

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
  return [radius * cosBinary64(phi), radius * sinBinary64(phi)];
}
