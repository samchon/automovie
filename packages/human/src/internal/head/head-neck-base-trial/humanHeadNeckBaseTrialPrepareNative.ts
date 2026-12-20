import { AutoMovieGeometryViewSection } from "@automovie/geometry";
import type {
  IAutoMovieHumanHeadNeckBaseTrial,
  IAutoMovieHumanHeadNeckCurves,
  IAutoMovieViewSection,
} from "@automovie/interface";

/**
 * Reuse only identical binary64 theta readings of this immutable template.
 * Fixed native-piece intervals use the engine's unchanged K/2K nodes;
 * variable height/site/preimage intervals are evaluated without retention.
 * No world radius, station, height, side phase or frame enters this map.
 * Its size is bounded by the fixed source-piece intervals' GL8 K=4/8 nodes,
 * and it is released with this one base solve.
 */
export function humanHeadNeckBaseTrialPrepareNative(
  template: IAutoMovieViewSection.ISection,
  work?: IAutoMovieHumanHeadNeckCurves.IWork,
): IAutoMovieHumanHeadNeckBaseTrial.IPolar {
  const readings: Map<
    number,
    IAutoMovieHumanHeadNeckBaseTrial.IPolarReading
  > = new Map();
  const boundaries: Set<number> = new Set([0, 2 * Math.PI]);
  for (const [q, arc] of template.conics.quarters.entries()) {
    const first: number = (q * Math.PI) / 2;
    const last: number = ((q + 1) * Math.PI) / 2;
    boundaries.add(first);
    boundaries.add(last);
    if (arc.start !== null) boundaries.add(first + arc.start.angle);
    if (arc.end !== null) boundaries.add(last - arc.end.angle);
  }
  return {
    boundaries: [...boundaries].sort((a: number, b: number): number => a - b),
    at(
      theta: number,
      fixedPartition: boolean,
    ): IAutoMovieHumanHeadNeckBaseTrial.IPolarReading {
      const previous:
        | IAutoMovieHumanHeadNeckBaseTrial.IPolarReading
        | undefined = fixedPartition ? readings.get(theta) : undefined;
      if (previous !== undefined) {
        if (work !== undefined) work.baseNativeReused++;
        return previous;
      }
      const value: IAutoMovieHumanHeadNeckBaseTrial.IPolarReading = {
        jet: AutoMovieGeometryViewSection.radius(template, theta),
        cos: Math.cos(theta),
        sin: Math.sin(theta),
      };
      if (work !== undefined) work.baseNativeEvaluations++;
      if (fixedPartition) readings.set(theta, value);
      return value;
    },
  };
}
