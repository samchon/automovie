import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeFireRing } from "../../models/nature/AutoMovieArchetypeFireRing";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";

/**
 * A wall of flat plates whose outer faces touch the outside circle, the middle
 * of the first of them toward `+Z`.
 */
export function declareFireRing(
  draw: IAutoMovieModelDraw<Dimension>,
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  plates: number,
  colors: Readonly<Record<AutoMovieArchetypeFireRing.Colored, string>>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFireRing.Affordance,
  Dimension
> {
  const wall = quantity<Dimension>("wall");
  const outer = scaled<Dimension>(0.5, quantity<Dimension>("diameter"));
  const inner = difference<Dimension>(outer, wall);
  /** Where the first plate begins, half its share of the circle before `+Z`. */
  const from: number = 90 - 180 / plates;
  return {
    type: "model",
    location,
    id: id ?? "fireRing",
    name: "fire ring",
    draw,
    parts: [
      {
        id: "plate",
        color: colors.wall,
        surface: "steel",
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer, inner },
            { y: quantity<Dimension>("height"), outer, inner },
          ],
          segments: plates,
          arc: { from, to: from + 360 },
          radii: "face",
        },
      },
    ],
    connections: [{ parent: { part: null }, child: { part: "plate" } }],
    sites: touching([
      {
        id: "edge",
        direction: "normal",
        at: {
          part: "plate",
          align: { y: "max" },
          offset: { z: difference<Dimension>(outer, scaled(0.5, wall)) },
        },
      },
      {
        id: "fire",
        direction: "along",
        at: { part: null },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}

type Dimension = AutoMovieArchetypeFireRing.Dimension;
