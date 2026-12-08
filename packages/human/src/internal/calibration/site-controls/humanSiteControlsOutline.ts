import type {
  IAutoMovieHumanSectionSite,
  IAutoMovieHumanSectionSource,
  IAutoMovieViewPart,
} from "@automovie/interface";

/**
 * Copy a signed original scalar, including its authored normalized jets,
 * bounds and zero closing knots.
 */
export function humanSiteControlsOutline(
  input: Pick<
    IAutoMovieHumanSectionSource,
    "sites" | "pole" | "poleJets" | "ranges" | "parameter"
  >,
  quarter: 0 | 1 | 2 | 3,
): IAutoMovieViewPart.IOutline {
  const knots: IAutoMovieViewPart.IKnot[] = input.sites.map(
    (site: IAutoMovieHumanSectionSite): IAutoMovieViewPart.IKnot => ({
      site: site.site,
      station: site.station,
      value: site.edges[quarter],
      ...(site.jets?.[quarter] === undefined
        ? {}
        : { jet: site.jets[quarter] }),
    }),
  );
  const pole: IAutoMovieHumanSectionSource["pole"] = input.pole;
  if (pole !== undefined && pole.end !== "top")
    knots.unshift({
      site: "bottom pole",
      station: pole.end === "both" ? pole.bottom : pole.station,
      value: 0,
      ...(input.poleJets?.bottom?.[quarter] === undefined
        ? {}
        : { jet: input.poleJets.bottom[quarter] }),
    });
  if (pole !== undefined && pole.end !== "bottom")
    knots.push({
      site: "top pole",
      station: pole.end === "both" ? pole.top : pole.station,
      value: 0,
      ...(input.poleJets?.top?.[quarter] === undefined
        ? {}
        : { jet: input.poleJets.top[quarter] }),
    });
  const range: IAutoMovieViewPart.IOutline["range"] = input.ranges?.[quarter];
  return {
    knots,
    ...(range === undefined ? {} : { range }),
    ...(input.parameter === undefined ? {} : { parameter: input.parameter }),
  };
}
