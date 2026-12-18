import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeSafe } from "../../models/furniture/AutoMovieArchetypeSafe";
import { SAFE_BANDS } from "./SAFE_BANDS";
import { SAFE_UNITS } from "./SAFE_UNITS";

const STEEL: string = "#2f3236";

/** A closed steel safe with its back at model Z zero. */
export function createSafeArchetype(
  params: AutoMovieArchetypeSafe.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeSafe.Affordance,
  AutoMovieArchetypeSafe.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw({
    family: "safe",
    units: SAFE_UNITS,
    seed,
    fixed: params,
    bands: SAFE_BANDS,
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(declareSafe(dimensions.value, params));
}

function declareSafe(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeSafe.Dimension,
    object
  >,
  params: AutoMovieArchetypeSafe.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSafe.Affordance,
  AutoMovieArchetypeSafe.Dimension
> {
  const { height, width, depth, clearHeight, clearWidth, door, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeSafe.Dimension, number>
    >;
  const right: boolean = params.hinge !== "left";
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms },
      { height, width, depth, clearHeight, clearWidth, door },
    );
  const body: number = law([
    { factor: 1, powers: { depth: 1 } },
    { factor: -1, powers: { door: 1 } },
  ]);
  const stile: number = law([
    { factor: 0.5, powers: { width: 1 } },
    { factor: -0.5, powers: { clearWidth: 1 } },
  ]);
  const rail: number = law([
    { factor: 0.5, powers: { height: 1 } },
    { factor: -0.5, powers: { clearHeight: 1 } },
  ]);
  return {
    id: params.id,
    name: "gun safe",
    dimensions,
    parts: [
      {
        id: "body",
        shape: { type: "box", width, height, depth: body },
        color: STEEL,
        surface: "steel",
      },
      ...["stile-left", "stile-right"].map(
        (id): IAutoMovieModelElement => ({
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
        (id): IAutoMovieModelElement => ({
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
    physics: { mass, material: "steel", rests: "steel" },
  };
}
