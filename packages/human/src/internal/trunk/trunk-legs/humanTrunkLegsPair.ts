import type {
  IAutoMovieHumanSourceDefinition,
  IAutoMovieHumanTrunkLegs,
  IAutoMovieHumanTrunkViews,
} from "@automovie/interface";

/** Bind both legs to the actual parent object; the regional factory owns retention and the unchanged measured distal spans. */
export function humanTrunkLegsPair(
  input: IAutoMovieHumanTrunkLegs.IInput,
  parent: IAutoMovieHumanSourceDefinition,
): IAutoMovieHumanTrunkLegs.IInput["legs"] {
  if (input.bindLeg === undefined) return input.legs;
  const station: number | undefined = input.views.sites.find(
    (site: IAutoMovieHumanTrunkViews.ISite): boolean =>
      site.site === "buttock",
  )?.y;
  if (station === undefined)
    throw new Error(
      "Coupled proximal legs require the actual named buttock station",
    );
  return {
    left: input.bindLeg("left", parent, station),
    right: input.bindLeg("right", parent, station),
  };
}
