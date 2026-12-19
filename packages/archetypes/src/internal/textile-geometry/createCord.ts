import { AutoMovieCoreModelCompiler } from "@automovie/core";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeCord } from "../../models/props/equipment/AutoMovieArchetypeCord";
import { CORD_BANDS } from "./CORD_BANDS";
import { CORD_UNITS } from "./CORD_UNITS";

/** A rope or a lace straight on the floor along X, held at either end. */
export function createCord(
  params: AutoMovieArchetypeCord.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeCord.Affordance,
  AutoMovieArchetypeCord.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    AutoMovieArchetypeCord.Dimension,
    { model: AutoMovieArchetypeCord.Model }
  >({
    family: "cord",
    units: CORD_UNITS,
    seed,
    fixed: params,
    choices: {
      model: {
        value: params.model,
        options: {
          rope: { bands: CORD_BANDS.rope },
          lace: { bands: CORD_BANDS.lace },
        },
      },
    },
  });
  if (!dimensions.success) return dimensions;
  const { length, diameter, linearMass } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeCord.Dimension, number>
  >;
  const rope: boolean = params.model === "rope";
  const radius: number = 0.5 * diameter;
  const first = { x: 0.5 * length, y: radius } as const;
  const second = { x: -0.5 * length, y: radius } as const;
  return AutoMovieArchetype.compile<
    AutoMovieArchetypeCord.Affordance,
    AutoMovieArchetypeCord.Dimension
  >({
    id: params.id ?? params.model,
    name: params.model,
    dimensions: dimensions.value,
    parts: [
      {
        id: "line",
        shape: {
          type: "strut",
          radius,
          from: { part: null, offset: second },
          to: { part: null, offset: first },
        },
        color: rope ? "#c9a96e" : "#f1f1ee",
      },
    ],
    sites: [
      {
        id: "firstEnd",
        kind: "handle",
        symmetry: "round",
        at: { part: null, offset: first },
        grip: rope ? "power" : "precision",
        aperture: diameter,
      },
      {
        id: "secondEnd",
        kind: "handle",
        symmetry: "round",
        at: {
          part: null,
          offset: second,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
        },
        grip: rope ? "power" : "precision",
        aperture: diameter,
      },
    ],
    physics: {
      massPer: { metre: linearMass, part: "line", along: "y" },
      material: "fabric",
    },
  });
}
