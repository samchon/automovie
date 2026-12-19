import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import type { AutoMovieArchetypeBookcase } from "../../models/furniture/AutoMovieArchetypeBookcase";
import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { declareStorageFaces } from "./declareStorageFaces";
import { drawStorage } from "./drawStorage";

/** The BILLY's one fixed and four adjustable shelves, at even steps. */
const SHELVES: number = 5;

/** Panel thickness and the base board under the lowest shelf, estimates, metres. */
const PANEL: number = 0.02;
const PLINTH: number = 0.12;

/** An open bookcase standing on the floor with its front toward `+Z`. */
export function createBookcaseArchetype(
  params: AutoMovieArchetypeBookcase.IParams = {},
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeBookcase.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw(
    drawStorage("bookcase", params, seed),
  );
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareBookcase(dimensions.value, params.id),
  );
}

function declareBookcase(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStorage.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBookcase.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  const { width, height, depth, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStorage.Dimension, number>
  >;
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
  ): number =>
    AutoMovieCoreModelCompiler.derive({ terms }, { width, depth });
  const inner: number = law([
    { factor: 1, powers: { width: 1 } },
    { factor: -2 * PANEL },
  ]);
  const shelf: number = law([
    { factor: 1, powers: { depth: 1 } },
    { factor: -PANEL },
  ]);
  const left: number = law([{ factor: 0.5, powers: { width: 1 } }]);
  const right: number = law([{ factor: -0.5, powers: { width: 1 } }]);
  const rear: number = law([{ factor: -0.5, powers: { depth: 1 } }]);
  const board = (part: string, tall: number): IAutoMovieModelElement => ({
    id: part,
    shape: { type: "box", width: inner, height: tall, depth: shelf },
    color: "#efece6",
  });
  return {
    id,
    name: "bookcase",
    dimensions,
    parts: [
      ...["side-left", "side-right"].map(
        (side): IAutoMovieModelElement => ({
          id: side,
          shape: { type: "box", width: PANEL, height, depth },
          color: "#efece6",
        }),
      ),
      {
        id: "back",
        shape: { type: "box", width: inner, height, depth: PANEL },
        color: "#efece6",
      },
      board("plinth", PLINTH),
      board("roof", PANEL),
      board("shelf", PANEL),
    ],
    repeats: [
      {
        parts: ["shelf"],
        at: { part: "back", align: { y: "min", z: "max" } },
        course: {
          type: "line",
          along: "y",
          align: "min",
          length: height,
          space: "evenly",
        },
        count: SHELVES,
        first: 1,
        sites: [
          {
            id: "shelf",
            kind: "stack-top",
            at: { part: "shelf", align: { y: "max" } },
          },
        ],
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { x: left } },
        child: { part: "side-left", align: { x: "max", y: "min" } },
      },
      {
        parent: { part: null, offset: { x: right } },
        child: { part: "side-right", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: null, offset: { z: rear } },
        child: { part: "back", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "back", align: { y: "min", z: "max" } },
        child: { part: "plinth", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "back", align: { y: "max", z: "max" } },
        child: { part: "roof", align: { y: "max", z: "min" } },
      },
      {
        parent: { part: null },
        child: { part: "shelf", align: { y: "max", z: "min" } },
      },
    ],
    sites: declareStorageFaces(width, height, depth),
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
