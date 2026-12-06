import type { IAutoMovieLoftPhaseSource } from "@automovie/interface";

import { validate } from "./validate";
import { radius as conicRadius } from "../../conic/engineViewConic/radius";

/** Read the native section's in-plane point at a phase. */
export function point(
  at: IAutoMovieLoftPhaseSource.IStation,
  phi: number,
): [number, number] {
  validate(at);
  let radius: number = 0;
  for (let i: number = 0; i < at.source.curves.length; i++) {
    const weight: number = at.weights[0]![i]!;
    if (weight !== 0) radius += weight * conicRadius(at.source.curves[i]!, phi)[0];
  }
  return [radius * Math.cos(phi), radius * Math.sin(phi)];
}
