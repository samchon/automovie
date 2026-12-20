import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import type { AutoMovieArchetypeGurney } from "../../models/furniture/AutoMovieArchetypeGurney";
import { BED_CORNERS } from "./BED_CORNERS";
import { declareBedSites } from "./declareBedSites";
import { drawBed } from "./drawBed";

/**
 * Caster radius, metres: half the Prime spec sheet's "Caster diameter 8" (20
 * cm)"
 * (https://www.stryker.com/content/dam/stryker/acute-care/products/primeseries/resources/Prime%20Series%20Spec%20Sheet%20Mkt%20Lit-369.pdf).
 */
const CASTER: number = 0.2 / 2;

/**
 * A stretcher with four casters, a litter and a mattress. No source read gives
 * its siderails' height, so they are absent.
 */
export function createGurneyArchetype(
  params: AutoMovieArchetypeGurney.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGurney.Affordance,
  AutoMovieArchetypeBed.Dimension
> {
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const litter = { dimension: "litter" } as const;
  const thickness = { dimension: "thickness" } as const;
  const overallWidth = { dimension: "overallWidth" } as const;
  const overallLength = { dimension: "overallLength" } as const;
  const mass = { dimension: "mass" } as const;
  const deck = { operator: "-", left: litter, right: 2 * CASTER } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "bed",
    name: "stretcher",
    draw: drawBed("gurney", params, seed),
    parts: [
      ...BED_CORNERS.map(
        ([k]): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, AutoMovieArchetypeBed.Dimension> => ({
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
        ([k, sx, x, , z]): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, AutoMovieArchetypeBed.Dimension> => ({
          parent: {
            part: "base",
            align: { y: "min", z },
            offset: {
              x: { operator: "*", left: 0.5 * sx, right: overallWidth },
            },
          },
          child: { part: `caster-${k}`, align: { x, y: "max", z } },
        }),
      ),
    ],
    sites: declareBedSites("mattress", width, length),
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
