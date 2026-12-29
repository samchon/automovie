import type { IAutoMovieEnvironmentRouteGraph } from "@automovie/interface";

/** Reverse both the path and each bound point in its directed index space. */
export function reverseRouteSection(
  section: IAutoMovieEnvironmentRouteGraph.ISection,
): IAutoMovieEnvironmentRouteGraph.ISection {
  const reversed = [...section.points].reverse();
  return {
    ...section,
    points: [reversed[0]!, reversed[1]!, ...reversed.slice(2)],
    ...(section.sites ? {
      sites: [...section.sites].reverse().map((ref) => ref.point === undefined
        ? ref : { ...ref, point: reversed.length - 1 - ref.point }),
    } : {}),
  };
}
