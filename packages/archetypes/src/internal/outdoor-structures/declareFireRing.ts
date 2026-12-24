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
 * A round wall, or one of flat plates whose outer faces touch the outside
 * circle, the middle of the first of them toward `+Z`.
 */
export function declareFireRing(
  draw: IAutoMovieModelDraw<Dimension>,
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  plates: number | undefined,
  colors: Readonly<Record<AutoMovieArchetypeFireRing.Colored, string>>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFireRing.Affordance,
  Dimension
> {
  const wall = quantity<Dimension>("wall");
  const outer = scaled<Dimension>(0.5, quantity<Dimension>("diameter"));
  const inner = difference<Dimension>(outer, wall);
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
          ...(plates === undefined ? {} : flat(plates)),
        },
      },
    ],
    connections: [{ parent: { part: null }, child: { part: "plate" } }],
    sites: touching([
      {
        id: "edge",
        at: {
          part: "plate",
          align: { y: "max" },
          offset: { z: difference<Dimension>(outer, scaled(0.5, wall)) },
        },
      },
      {
        id: "fire",
        at: { part: null },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "steel" },
  };
}

type Dimension = AutoMovieArchetypeFireRing.Dimension;

/** Plates of equal width, the first beginning half its share before `+Z`. */
function flat(plates: number) {
  const from: number = 90 - 180 / plates;
  return {
    segments: plates,
    arc: { from, to: from + 360 },
    radii: "face",
  } as const;
}
