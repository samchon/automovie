import type {
  IAutoMovieHumanConicLoft,
  IAutoMovieHumanConicSection,
} from "@automovie/interface";

import { humanConicSectionResolve } from "../../conic/conic-section/humanConicSectionResolve";
import type { IHumanF1CentresSectionResult } from "./IHumanF1CentresSectionResult";

/**
 * The mean reach of a section's four guides and their mean point in the chart, from the family's fields at one station.
 */
export function humanF1CentresSection(
  family: IAutoMovieHumanConicLoft.IFamily,
  read: (s: number) => number[],
  station: number,
): IHumanF1CentresSectionResult {
  const chain: IAutoMovieHumanConicSection.IChain = humanConicSectionResolve(
    read(station),
    family.layout,
  );
  const guides: [number, number][] = chain.guides.map(
    (k: number): [number, number] => [
      chain.input.points[k]![0],
      chain.input.points[k]![1],
    ],
  );
  if (guides.length !== 4)
    throw new Error("a section of " + family.name + " has " + guides.length + " guides, four expected");
  return {
    radius: guides.reduce((sum: number, p: [number, number]): number => sum + Math.hypot(p[0], p[1]), 0) / 4,
    centroid: [
      (guides[0]![0] + guides[1]![0] + guides[2]![0] + guides[3]![0]) / 4,
      (guides[0]![1] + guides[1]![1] + guides[2]![1] + guides[3]![1]) / 4,
    ],
  };
}
