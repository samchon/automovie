import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import { AutoMovieArchetypeRaceRail } from "../../sport/field/AutoMovieArchetypeRaceRail";

/**
 * A post and the rail from its top to the next post's, repeated round an oval of
 * two straights and two half circles. The home straight runs toward +Z on the -X
 * side, and the last post stands closer to the first where the lap ends.
 */
export function declareRaceRail(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeRaceRail.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRaceRail.Affordance,
  AutoMovieArchetypeRaceRail.Dimension
> {
  const { radius, height, post, spacing, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeRaceRail.Dimension, number>
    >;
  const white: string = "#f4f4f4";
  return {
    id,
    name: "racecourse inner rail",
    dimensions,
    parts: [
      {
        id: "post",
        color: white,
        shape: {
          type: "strut",
          radius: post,
          from: { part: null },
          to: { part: null, offset: { y: height } },
        },
      },
      {
        id: "rail",
        color: white,
        shape: {
          type: "strut",
          radius: post,
          from: { part: "post", align: { y: "max" } },
          to: { part: "post", align: { y: "max" }, copy: "next" },
        },
      },
    ],
    repeats: [
      {
        parts: ["post", "rail"],
        course: {
          type: "oval",
          lap: AutoMovieArchetypeRaceRail.LAP,
          radius,
        },
        spacing,
      },
    ],
    sites: [
      { id: "start", kind: "surface", at: { part: "post-0", align: { y: "min" } } },
    ],
    // One post and its rail weigh the stated mass, and 202 stand round a mile
    // at 8 m.
    physics: { mass: 202 * mass, material: "aluminium" },
  };
}
