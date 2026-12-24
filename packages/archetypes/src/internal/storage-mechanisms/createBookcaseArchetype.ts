import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBookcase } from "../../models/furniture/AutoMovieArchetypeBookcase";
import type { AutoMovieArchetypeStorage } from "../../models/furniture/AutoMovieArchetypeStorage";
import { touching } from "../contact-surfaces/touching";
import { declareStorageFaces } from "./declareStorageFaces";
import { drawStorage } from "./drawStorage";

/**
 * An open bookcase standing on the floor with its front toward `+Z`: two sides,
 * a back, a base board, a roof and shelves that share the height between them.
 */
export function createBookcaseArchetype(
  params: AutoMovieArchetypeBookcase.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBookcase.Affordance,
  AutoMovieArchetypeStorage.Dimension
> {
  const shelves: number = params.shelves ?? 5;
  const draw = drawStorage("bookcase", params, seed, shelves);
  type Node<T> = IAutoMovieModelDeclaration.INode<T, AutoMovieArchetypeStorage.Dimension>;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const mass = { dimension: "mass" } as const;
  const panel = { dimension: "panel" } as const;
  const plinth = { dimension: "plinth" } as const;
  const inner = {
    operator: "-",
    left: width,
    right: { operator: "*", left: 2, right: panel },
  } as const;
  const shelf = { operator: "-", left: depth, right: panel } as const;
  const left = { operator: "/", left: width, right: 2 } as const;
  const right = { operator: "*", left: width, right: -0.5 } as const;
  const board = (
    part: string,
    tall: IAutoMovieModelDeclaration.IBind<
      number,
      AutoMovieArchetypeStorage.Dimension
    >,
  ): Node<IAutoMovieModelElement> => ({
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
          shape: { type: "box", width: panel, height, depth },
          color: "#efece6",
        }),
      ),
      {
        id: "back",
        shape: { type: "box", width: inner, height, depth: panel },
        color: "#efece6",
      },
      board("plinth", plinth),
      board("roof", panel),
      board("shelf", panel),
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
          length: {
            operator: "-",
            left: height,
            right: { operator: "+", left: plinth, right: panel },
          },
          space: "start",
        },
        count: shelves,
        first: 1,
        sites: touching([
          {
            id: "shelf",
            kind: "stack-top",
            at: { part: "shelf", align: { y: "max" } },
          },
        ]),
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
    sites: touching(declareStorageFaces(width, height, depth)),
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
