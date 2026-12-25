import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeRaceRail } from "../../models/sport/field/AutoMovieArchetypeRaceRail";
import { touching } from "../contact-surfaces/touching";
import { TRACK_COLORS } from "./TRACK_COLORS";

/**
 * A post and the rail from its top to the next post's, repeated round an oval of
 * two straights and two half circles. The home straight runs toward +Z on the -X
 * side, and the last post stands closer to the first where the lap ends.
 */
export function declareRaceRail(
  draw: IAutoMovieModelDraw<AutoMovieArchetypeRaceRail.Dimension>,
  params: AutoMovieArchetypeRaceRail.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeRaceRail.Affordance,
  AutoMovieArchetypeRaceRail.Dimension
> {
  const radius = { dimension: "radius" } as const;
  const height = { dimension: "height" } as const;
  const post = { dimension: "post" } as const;
  const spacing = { dimension: "spacing" } as const;
  const mass = { dimension: "mass" } as const;
  const colors = { ...TRACK_COLORS.raceRail, ...params.colors };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "raceRail",
    name: "racecourse inner rail",
    draw,
    // Each length of the rail runs from the head of one post to the next.
    fits: [{ parts: ["post", "rail"], depth: post }],
    parts: [
      {
        id: "post",
        color: colors.rail,
        shape: {
          type: "strut",
          radius: post,
          from: { part: null },
          to: { part: null, offset: { y: height } },
        },
      },
      {
        id: "rail",
        color: colors.rail,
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
          lap: { dimension: "lap" },
          radius,
        },
        spacing,
        // One post and its rail weigh the stated mass together.
        mass,
      },
    ],
    sites: touching([
      { id: "start", at: { part: "post-0", align: { y: "min" } } },
    ]),
    physics: { material: "aluminium" },
  };
}
