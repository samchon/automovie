import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeSquashCourt } from "../../models/sport/court/AutoMovieArchetypeSquashCourt";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";

type Dimension = AutoMovieArchetypeSquashCourt.Dimension;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/**
 * Four walls round the floor, the front one at +Z to its out line and the sides
 * falling from it to the back wall's, with the tin across the front.
 */
export function declareSquashCourt(
  draw: IAutoMovieModelDraw<Dimension>,
  params: AutoMovieArchetypeSquashCourt.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSquashCourt.Affordance,
  Dimension
> {
  const width = quantity<Dimension>("width");
  const thickness = quantity<Dimension>("thickness");
  const front = scaled(0.5, quantity<Dimension>("length"));
  const rear = scaled(-1, front);
  const frontLine = quantity<Dimension>("front");
  const backLine = quantity<Dimension>("back");
  const outer = sum(width, scaled(2, thickness));
  const plaster: string = "#f4f4f0";
  // The left is a player's who faces the front wall.
  const sides = [
    { name: "leftWall", side: 1 },
    { name: "rightWall", side: -1 },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "squashCourt",
    name: "squash court",
    draw,
    parts: [
      {
        id: "frontWall",
        color: plaster,
        shape: { type: "box", width: outer, height: frontLine, depth: thickness },
      },
      {
        id: "backWall",
        color: plaster,
        shape: { type: "box", width: outer, height: backLine, depth: thickness },
      },
      ...sides.map(
        // Its outline runs from the back of the court (-X) to the front.
        ({ name }): Node<IAutoMovieModelElement> => ({
          id: name,
          color: plaster,
          shape: {
            type: "extrusion",
            outer: [
              { x: rear, y: 0 },
              { x: front, y: 0 },
              { x: front, y: frontLine },
              { x: rear, y: backLine },
            ],
            depth: thickness,
          },
        }),
      ),
      {
        id: "tin",
        color: "#c0392b",
        shape: {
          type: "box",
          width,
          height: quantity<Dimension>("tin"),
          depth: quantity<Dimension>("tinDepth"),
        },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { z: front } },
        child: { part: "frontWall", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: null, offset: { z: rear } },
        child: { part: "backWall", align: { y: "min", z: "max" } },
      },
      ...sides.map(
        ({ name, side }): Node<IAutoMovieModelConnection> => ({
          parent: {
            part: null,
            offset: { x: scaled(0.5 * side, sum(width, thickness)) },
            turn: { y: -90 },
          },
          child: { part: name },
        }),
      ),
      {
        parent: { part: null, offset: { z: front } },
        child: { part: "tin", align: { y: "min", z: "max" } },
      },
    ],
    sites: touching([
      {
        id: "front",
        kind: "socket",
        at: { part: "frontWall", align: { z: "min" } },
      },
      {
        id: "back",
        kind: "socket",
        at: { part: "backWall", align: { z: "max" } },
      },
      {
        // The top's edge toward the players.
        id: "tin",
        kind: "socket",
        at: { part: "tin", align: { y: "max", z: "min" } },
      },
      {
        id: "t",
        kind: "socket",
        at: {
          part: null,
          offset: { z: difference(front, quantity<Dimension>("short")) },
        },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "concrete" },
  };
}
