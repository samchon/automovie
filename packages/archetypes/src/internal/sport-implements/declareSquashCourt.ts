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
import { SPORT_COLORS } from "./SPORT_COLORS";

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
  const colors = { ...SPORT_COLORS.squashCourt, ...params.colors };
  const width = quantity<Dimension>("width");
  const thickness = quantity<Dimension>("thickness");
  const front = scaled(0.5, quantity<Dimension>("length"));
  const rear = scaled(-1, front);
  const frontLine = quantity<Dimension>("front");
  const backLine = quantity<Dimension>("back");
  const outer = sum(width, scaled(2, thickness));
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
        color: colors.walls,
        shape: { type: "box", width: outer, height: frontLine, depth: thickness },
      },
      {
        id: "backWall",
        color: colors.walls,
        shape: { type: "box", width: outer, height: backLine, depth: thickness },
      },
      ...sides.map(
        // Its outline runs from the back of the court (-X) to the front.
        ({ name }): Node<IAutoMovieModelElement> => ({
          id: name,
          color: colors.walls,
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
        color: colors.tin,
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
            offset: { x: scaled(scaled<Dimension>(0.5, side), sum(width, thickness)) },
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
    relations: [{ type: "on", things: ["tin"], of: "frontWall" }],
    sites: touching([
      {
        id: "face",
        at: { part: "frontWall", align: { z: "min" } },
      },
      {
        id: "back",
        at: { part: "backWall", align: { z: "max" } },
      },
      {
        // The top's edge toward the players.
        id: "tin",
        at: { part: "tin", align: { y: "max", z: "min" } },
      },
      {
        id: "t",
        at: {
          part: null,
          offset: { z: difference(front, quantity<Dimension>("short")) },
        },
      },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "concrete" },
  };
}
type Dimension = AutoMovieArchetypeSquashCourt.Dimension;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
