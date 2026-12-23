import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeSafe } from "../../models/furniture/AutoMovieArchetypeSafe";
import { SAFE_BANDS } from "./SAFE_BANDS";
import { SAFE_UNITS } from "./SAFE_UNITS";

type Dimension = AutoMovieArchetypeSafe.Dimension;

const STEEL: string = "#2f3236";

/** A closed steel safe with its back at model Z zero. */
export function createSafeArchetype(
  params: AutoMovieArchetypeSafe.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSafe.Affordance, Dimension> {
  const right: boolean = params.hinge === "right";
  const height = { dimension: "height" } as const;
  const width = { dimension: "width" } as const;
  const depth = { dimension: "depth" } as const;
  const clearHeight = { dimension: "clearHeight" } as const;
  const clearWidth = { dimension: "clearWidth" } as const;
  const door = { dimension: "door" } as const;
  const body: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
    operator: "-",
    left: depth,
    right: door,
  };
  const stile: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
    operator: "*",
    left: 0.5,
    right: { operator: "-", left: width, right: clearWidth },
  };
  const rail: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
    operator: "*",
    left: 0.5,
    right: { operator: "-", left: height, right: clearHeight },
  };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "safe",
    name: "gun safe",
    draw: {
      family: "safe",
      units: SAFE_UNITS,
      seed,
      fixed: params,
      bands: SAFE_BANDS,
    },
    parts: [
      {
        id: "body",
        shape: { type: "box", width, height, depth: body },
        color: STEEL,
        surface: "steel",
      },
      ...["stile-left", "stile-right"].map(
        (
          id,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id,
          shape: {
            type: "box",
            width: stile,
            height,
            depth: door,
          },
          color: STEEL,
          surface: "steel",
        }),
      ),
      ...["rail-top", "rail-bottom"].map(
        (
          id,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id,
          shape: {
            type: "box",
            width: clearWidth,
            height: rail,
            depth: door,
          },
          color: STEEL,
          surface: "steel",
        }),
      ),
      {
        id: "door",
        shape: {
          type: "box",
          width: clearWidth,
          height: clearHeight,
          depth: door,
        },
        color: "#3a3e43",
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "body", align: { y: "min", z: "min" } },
      },
      ...(
        [
          ["stile-left", { x: "max" }],
          ["stile-right", { x: "min" }],
          ["rail-top", { y: "max" }],
          ["rail-bottom", { y: "min" }],
          ["door", {}],
        ] as const
      ).map(
        ([part, edge]): IAutoMovieModelConnection => ({
          parent: { part: "body", align: { ...edge, z: "max" } },
          child: { part, align: { ...edge, z: "min" } },
        }),
      ),
    ],
    joints: [
      {
        id: "door",
        kind: "hinge",
        at: {
          part: right ? "stile-left" : "stile-right",
          align: { x: right ? "min" : "max", z: "max" },
          facing: {
            out: { x: 0, y: right ? 1 : -1, z: 0 },
            along: { x: right ? -1 : 1, y: 0, z: 0 },
          },
        },
        carries: ["door"],
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: "steel",
      rests: "steel",
    },
  };
}
