import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBookcase } from "../../models/furniture/AutoMovieArchetypeBookcase";
import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { declareStorageFaces } from "./declareStorageFaces";
import { drawStorage } from "./drawStorage";

/** The BILLY's one fixed shelf, on the base board, and four adjustable ones. */
const SHELVES: number = 5;

/** Authored thickness of a panel and height of the base board under the lowest shelf, metres. */
const PANEL: number = 0.02;
const PLINTH: number = 0.12;

/** An open bookcase standing on the floor with its front toward `+Z`. */
export function createBookcaseArchetype(
  params: AutoMovieArchetypeBookcase.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBookcase.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  const draw = drawStorage("bookcase", params, seed);
  type Node<T> = IAutoMovieModelDeclaration.INode<T, AutoMovieArchetypeStorage.Dimension>;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const mass = { dimension: "mass" } as const;
  const inner = { operator: "-", left: width, right: 2 * PANEL } as const;
  const shelf = { operator: "-", left: depth, right: PANEL } as const;
  const left = { operator: "/", left: width, right: 2 } as const;
  const right = { operator: "*", left: width, right: -0.5 } as const;
  const board = (part: string, tall: number): Node<IAutoMovieModelElement> => ({
    id: part,
    shape: { type: "box", width: inner, height: tall, depth: shelf },
    color: "#efece6",
  });

  const rear = { operator: "*", left: depth, right: -0.5 } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "storage",
    name: "bookcase",
    draw,
    parts: [
      ...["side-left", "side-right"].map(
        (side): Node<IAutoMovieModelElement> => ({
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
        // From the base board's top to the roof, a bay over every shelf.
        at: { part: "plinth", align: { y: "max", z: "min" } },
        course: {
          type: "line",
          along: "y",
          align: "min",
          length: { operator: "-", left: height, right: PLINTH + PANEL },
          space: "start",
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
        child: { part: "shelf", align: { y: "min", z: "min" } },
      },
    ],
    sites: declareStorageFaces(width, height, depth),
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
