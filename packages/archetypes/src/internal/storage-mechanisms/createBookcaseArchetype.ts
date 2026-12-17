import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { AutoMovieArchetypeBookcase } from "../../furniture/AutoMovieArchetypeBookcase";
import type { AutoMovieArchetypeStorage } from "../../furniture/AutoMovieArchetypeStorage";
import { declareStorageFaces } from "./declareStorageFaces";
import { drawStorage } from "./drawStorage";

/** The BILLY's one fixed and four adjustable shelves, at even steps. */
const SHELVES: readonly number[] = [1, 2, 3, 4, 5];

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
  const inner: number = width - 2 * PANEL;
  const board = (part: string, tall: number): IAutoMovieModelElement => ({
    id: part,
    shape: { type: "box", width: inner, height: tall, depth: depth - PANEL },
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
      ...SHELVES.map(
        (k): IAutoMovieModelElement => board(`shelf-${k}`, PANEL),
      ),
    ],
    connections: [
      {
        parent: { part: null, offset: { x: width / 2 } },
        child: { part: "side-left", align: { x: "max", y: "min" } },
      },
      {
        parent: { part: null, offset: { x: -width / 2 } },
        child: { part: "side-right", align: { x: "min", y: "min" } },
      },
      {
        parent: { part: null, offset: { z: -depth / 2 } },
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
      ...SHELVES.map(
        (k): IAutoMovieModelConnection => ({
          parent: {
            part: "back",
            align: { y: "min", z: "max" },
            offset: { y: (height * k) / (SHELVES.length + 1) },
          },
          child: { part: `shelf-${k}`, align: { y: "max", z: "min" } },
        }),
      ),
    ],
    sites: [
      ...SHELVES.map(
        (k): IAutoMovieModelSite<`shelf${number}`> => ({
          id: `shelf${k}`,
          kind: "stack-top",
          at: { part: `shelf-${k}`, align: { y: "max" } },
        }),
      ),
      ...declareStorageFaces(width, height, depth),
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
