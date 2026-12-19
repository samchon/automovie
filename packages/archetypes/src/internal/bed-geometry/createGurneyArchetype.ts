import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import type { AutoMovieArchetypeGurney } from "../../models/furniture/AutoMovieArchetypeGurney";
import { HALF } from "../model-laws/HALF";
import { BED_CORNERS } from "./BED_CORNERS";
import { declareBedSites } from "./declareBedSites";
import { drawBed } from "./drawBed";

/**
 * Caster radius, metres: half the Prime spec sheet's "Caster diameter 8" (20
 * cm)"
 * (https://www.stryker.com/content/dam/stryker/acute-care/products/primeseries/resources/Prime%20Series%20Spec%20Sheet%20Mkt%20Lit-369.pdf).
 */
const CASTER: number = AutoMovieCoreModelCompiler.derive(HALF, { a: 0.2 });

/**
 * A stretcher with four casters, a litter and a mattress. No source read gives
 * its siderails' height, so they are absent.
 */
export function createGurneyArchetype(
  params: AutoMovieArchetypeGurney.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeGurney.Affordance,
  AutoMovieArchetypeBed.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawBed("gurney", params, seed),
  );
  if (!dimensions.success) return dimensions;
  const {
    width,
    length,
    litter,
    thickness,
    overallWidth,
    overallLength,
    mass,
  } = dimensions.value.values as Readonly<
    Record<AutoMovieArchetypeBed.Dimension, number>
  >;
  const deck: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { litter: 1 } },
        { factor: -2 * CASTER },
      ],
    },
    { litter },
  );
  return AutoMovieArchetype.compile({
    id: params.id,
    name: "stretcher",
    dimensions: dimensions.value,
    parts: [
      ...BED_CORNERS.map(
        ([k]): IAutoMovieModelElement => ({
          id: `caster-${k}`,
          shape: { type: "sphere", radius: CASTER },
          color: "#3a3d42",
        }),
      ),
      {
        id: "base",
        shape: {
          type: "box",
          width,
          height: deck,
          depth: overallLength,
        },
        color: "#c9cdd2",
      },
      {
        id: "mattress",
        shape: { type: "box", width, height: thickness, depth: length },
        color: "#e7e3da",
        density: 0.3,
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: litter } },
        child: { part: "base", align: { y: "max" } },
      },
      {
        parent: { part: "base", align: { y: "max" } },
        child: { part: "mattress", align: { y: "min" } },
      },
      ...BED_CORNERS.map(
        ([k, sx, x, , z]): IAutoMovieModelConnection => ({
          parent: {
            part: "base",
            align: { y: "min", z },
            offset: {
              x: AutoMovieCoreModelCompiler.derive(
                { terms: [{ factor: 0.5 * sx, powers: { overallWidth: 1 } }] },
                { overallWidth },
              ),
            },
          },
          child: { part: `caster-${k}`, align: { x, y: "max", z } },
        }),
      ),
    ],
    sites: declareBedSites("mattress", width, length),
    physics: { mass, material: "composite", acoustic: "soft" },
  });
}
