import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import type { AutoMovieArchetypeFireRing } from "../../models/nature/AutoMovieArchetypeFireRing";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { ringForm } from "../detail-forms/ringForm";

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
  detail?: AutoMovieArchetypeDetail.TMode,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFireRing.Affordance,
  Dimension
> {
  const wall = quantity<Dimension>("wall");
  const outer = scaled<Dimension>(0.5, quantity<Dimension>("diameter"));
  const inner = difference<Dimension>(outer, wall);
  const model: IAutoMovieModelDeclaration<AutoMovieArchetypeFireRing.Affordance, Dimension> = {
    type: "model",
    location,
    id: id ?? "fireRing",
    name: "fire ring",
    draw,
    parts: [
      {
        id: "plate",
        roughness: 0.8,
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
  if (detail !== "high") return model;
  return AutoMovieArchetypeDetail.apply(model, {
    detail,
    drawings: [{
      part: "plate",
      // The round strip has only two exposed rims. The boundaries between
      // its convex cells are not seams in the steel.
      form: plates === undefined
        ? ringForm([
            [0.875, 0], [1, 0.003], [1, 0.997], [0.875, 1],
            [0.125, 1], [0, 0.997], [0, 0.003], [0.125, 0],
          ])
        : { type: "truncate", share: 0.125 },
    }],
  });
}

type Dimension = AutoMovieArchetypeFireRing.Dimension;

/** Plates of equal width, the first beginning half its share before `+Z`. */
function flat(plates: number) {
  const half = { operator: "/", left: 180, right: plates } as const;
  return {
    segments: plates,
    arc: { from: difference<Dimension>(90, half), to: difference<Dimension>(450, half) },
    radii: "face",
  } as const;
}
