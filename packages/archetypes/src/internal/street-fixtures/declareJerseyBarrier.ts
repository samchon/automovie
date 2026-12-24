import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeJerseyBarrier } from "../../models/architecture/structure/AutoMovieArchetypeJerseyBarrier";
import type { AutoMovieArchetypeObstacle } from "../../models/architecture/structure/AutoMovieArchetypeObstacle";
import { touching } from "../contact-surfaces/touching";
import { JERSEY_BARRIER_LOWER_FACE } from "./JERSEY_BARRIER_LOWER_FACE";

/**
 * Three blocks on each other: the vertical curb, the lower faces sloping in at
 * their angle and the upper faces running on to the top's depth.
 */
export function declareJerseyBarrier(
  params: AutoMovieArchetypeJerseyBarrier.IParams,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeObstacle.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeJerseyBarrier.Affordance,
  AutoMovieArchetypeObstacle.Dimension
> {
  const length = { dimension: "length" } as const;
  const height = { dimension: "height" } as const;
  const width = { dimension: "width" } as const;
  const top = { dimension: "top" } as const;
  const curb = { dimension: "curb" } as const;
  const lowerFace = { dimension: "lowerFace" } as const;
  const massPerMetre = { dimension: "massPerMetre" } as const;
  const color: string = "#b5b2aa";
  // The lower face's edges: the curb's top edges, and where a line from each at
  // the face's angle reaches the face's height.
  const foot = (x: "min" | "max", z: "min" | "max") =>
    ({ part: "curb", align: { x, y: "max", z } }) as const;
  const head = (
    x: "min" | "max",
    z: "min" | "max",
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, AutoMovieArchetypeObstacle.Dimension> => ({
    part: "curb",
    cast: {
      from: foot(x, z),
      toward: {
        to: {
          ...foot(x, z),
          // Each face leans in toward the barrier's middle.
          turn: {
            x:
              z === "max"
                ? JERSEY_BARRIER_LOWER_FACE - 90
                : 90 - JERSEY_BARRIER_LOWER_FACE,
          },
          reach: { y: 1 },
        },
      },
      stop: {
        plane: {
          part: "curb",
          align: { y: "max" },
          offset: { y: lowerFace },
        },
      },
    },
  });
  // Half the top's depth, from the barrier's middle to each top edge.
  const edge = (side: 1 | -1) => ({
    operator: "*",
    left: side * 0.5,
    right: top,
  } as const);
  const crown = (
    x: "min" | "max",
    side: 1 | -1,
  ): IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, AutoMovieArchetypeObstacle.Dimension> => ({
    part: "curb",
    align: { x, y: "min" },
    offset: { y: height, z: edge(side) },
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "jerseyBarrier",
    name: "concrete barrier",
    draw,
    parts: [
      {
        id: "curb",
        color,
        shape: { type: "box", width: length, height: curb, depth: width },
      },
      {
        id: "lower",
        color,
        shape: {
          type: "convex",
          points: [
            foot("min", "min"),
            foot("max", "min"),
            foot("min", "max"),
            foot("max", "max"),
            head("min", "min"),
            head("max", "min"),
            head("min", "max"),
            head("max", "max"),
          ],
        },
      },
      {
        id: "upper",
        color,
        // From the lower faces' top edges in to the top's edges.
        shape: {
          type: "convex",
          points: [
            head("min", "min"),
            head("max", "min"),
            head("min", "max"),
            head("max", "max"),
            crown("min", -1),
            crown("max", -1),
            crown("min", 1),
            crown("max", 1),
          ],
        },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "curb", align: { y: "min", z: "min" } },
      },
      // Its points already lie in the model.
      { parent: { part: null }, child: { part: "lower" } },
      { parent: { part: null }, child: { part: "upper" } },
    ],
    sites: touching([
      {
        id: "top",
        kind: "surface",
        at: { part: "upper", align: { y: "max", z: "center" } },
        width: length,
        depth: top,
      },
      {
        id: "edge",
        kind: "ledge",
        at: { part: "upper", align: { y: "max", z: "center" }, offset: { z: edge(1) } },
        length,
      },
    ]),
    physics: {
      massPer: { metre: massPerMetre, part: "curb", along: "x" },
      material: "concrete",
    },
  };
}
