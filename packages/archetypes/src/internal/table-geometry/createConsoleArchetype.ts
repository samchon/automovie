import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeConsole } from "../../models/furniture/AutoMovieArchetypeConsole";
import { CONSOLE_BANDS } from "./CONSOLE_BANDS";
import { CONSOLE_SIZES } from "./CONSOLE_SIZES";
import { CONSOLE_UNITS } from "./CONSOLE_UNITS";

type Dimension = AutoMovieArchetypeConsole.Dimension;

/**
 * A Winsted E-SOC base console's overall depth, 34-5/8 in, and its work
 * surface's depth, 20 in, and thickness, 1-1/8 in, metres, from the maker's
 * sheet in `CONSOLE_BANDS`.
 */
const DEPTH: number = 34.625 * AutoMovieArchetypeUnits.INCH;
const SURFACE: number = 20 * AutoMovieArchetypeUnits.INCH;
const THICKNESS: number = 1.125 * AutoMovieArchetypeUnits.INCH;

/** An end panel's thickness under the work surface: an estimate, metres. */
const PANEL: number = 0.03;
const GREY: string = "#5a5f66";
const PANELS = [
  { id: "panel-left", edge: "max" },
  { id: "panel-right", edge: "min" },
] as const;

const MASS_LIMIT: IAutoMovieModelLimit<Dimension> = {
  minimum: 0,
  maximum: null,
  open: "minimum",
  required: true,
  unit: "kg",
  source: "Supply the measured empty control console mass in kilograms.",
};

/** A control console with two end panels and a recessed equipment body. */
export function createConsoleArchetype(
  params: AutoMovieArchetypeConsole.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeConsole.Affordance,
  Dimension
> {
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const leg: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
    operator: "-",
    left: height,
    right: THICKNESS,
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "console",
    name: params.size ? `control console ${params.size}` : "control console",
    draw: {
      family: "console",
      units: CONSOLE_UNITS,
      seed,
      fixed: params,
      bands: CONSOLE_BANDS,
      limits: { mass: MASS_LIMIT },
      choices: {
        size: {
          value: params.size ?? (seed === undefined ? "48in" : undefined),
          options: {
            "48in": { figures: CONSOLE_SIZES["48in"] },
            "60in": { figures: CONSOLE_SIZES["60in"] },
            "72in": { figures: CONSOLE_SIZES["72in"] },
          },
        },
      },
    },
    parts: [
      {
        id: "surface",
        shape: { type: "box", width, height: THICKNESS, depth: SURFACE },
        color: "#c9c4b8",
      },
      ...PANELS.map(
        (
          panel,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: panel.id,
          shape: {
            type: "box",
            width: PANEL,
            height: leg,
            depth: SURFACE,
          },
          color: GREY,
        }),
      ),
      {
        id: "equipment",
        shape: { type: "box", width, height, depth: DEPTH - SURFACE },
        color: GREY,
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "equipment", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "equipment", align: { y: "max", z: "max" } },
        child: { part: "surface", align: { y: "max", z: "min" } },
      },
      ...PANELS.map(
        (panel) =>
          ({
            parent: { part: "surface", align: { x: panel.edge, y: "min" } },
            child: { part: panel.id, align: { x: panel.edge, y: "max" } },
          }) as const,
      ),
    ],
    sites: [
      {
        id: "surface",
        kind: "surface",
        at: { part: "surface", align: { y: "max" } },
        width,
        depth: SURFACE,
      },
      {
        id: "edge",
        kind: "ledge",
        at: { part: "surface", align: { y: "max", z: "max" } },
        length: width,
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "metal",
    },
  };
}
