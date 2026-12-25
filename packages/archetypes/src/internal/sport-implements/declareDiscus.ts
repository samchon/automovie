import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeDiscus } from "../../models/sport/equipment/AutoMovieArchetypeDiscus";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { SPORT_COLORS } from "./SPORT_COLORS";

/**
 * A disc lying flat on the floor, level across its middle and tapering straight
 * from there to a metal rim of a round section.
 */
export function declareDiscus(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeDiscus.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDiscus.Affordance,
  Dimension
> {
  const colors = { ...SPORT_COLORS.discus, ...params.colors };
  const thickness = quantity<Dimension>("thickness");
  const mass = quantity<Dimension>("mass");
  const flat = scaled(0.5, quantity<Dimension>("flat"));
  const rim = quantity<Dimension>("rim");
  const bar = scaled(0.5, rim);
  /** The middle of the rim's round section, from the axis and off the floor. */
  const seat = difference(scaled(0.5, quantity<Dimension>("diameter")), bar);
  const middle = scaled(0.5, thickness);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "discus",
    name: params.kind === undefined ? "discus" : `${params.kind}'s discus`,
    draw,
    parts: [
      {
        id: "disc",
        color: colors.disc,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: flat },
            { y: difference(middle, bar), outer: seat },
            { y: sum(middle, bar), outer: seat },
            { y: thickness, outer: flat },
          ],
        },
      },
      {
        // Its outer half stands clear of the body as the round edge.
        id: "rim",
        color: colors.rim,
        surface: "steel",
        density: quantity<Dimension>("rimDensity"),
        shape: { type: "torus", radius: seat, tube: bar },
      },
    ],
    // The rim's inner half lies in the body.
    fits: [{ parts: ["disc", "rim"], depth: bar }],
    connections: [
      { parent: { part: null }, child: { part: "disc" } },
      {
        parent: { part: null, offset: { y: middle } },
        child: { part: "rim" },
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "none",
        at: { part: null, offset: { y: middle } },
        aperture: thickness,
      },
      {
        id: "edge",
        at: { part: null, offset: { y: sum(middle, bar), z: seat } },
        length: quantity<Dimension>("hook"),
      },
    ]),
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}

type Dimension = AutoMovieArchetypeDiscus.Dimension;
