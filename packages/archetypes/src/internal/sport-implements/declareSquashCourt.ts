import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeSquashCourt } from "../../models/sport/court/AutoMovieArchetypeSquashCourt";
import { SQUASH_COURT_BACK } from "./SQUASH_COURT_BACK";
import { SQUASH_COURT_FRONT } from "./SQUASH_COURT_FRONT";
import { SQUASH_COURT_LENGTH } from "./SQUASH_COURT_LENGTH";
import { SQUASH_COURT_SHORT } from "./SQUASH_COURT_SHORT";
import { SQUASH_COURT_TIN } from "./SQUASH_COURT_TIN";
import { SQUASH_COURT_WIDTH } from "./SQUASH_COURT_WIDTH";

/**
 * Four walls round the floor, the front one at +Z to its out line and the sides
 * falling from it to the back wall's, with the tin across the front.
 */
export function declareSquashCourt(
  draw: IAutoMovieModelDraw<never>,
  params: AutoMovieArchetypeSquashCourt.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypeSquashCourt.Affordance, never> {
  const thickness: number = 0.1;
  const front: number = SQUASH_COURT_LENGTH / 2;
  const plaster: string = "#f4f4f0";
  const sides = [
    { name: "leftWall", x: -(SQUASH_COURT_WIDTH + thickness) / 2 },
    { name: "rightWall", x: (SQUASH_COURT_WIDTH + thickness) / 2 },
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
        shape: {
          type: "box",
          width: SQUASH_COURT_WIDTH + 2 * thickness,
          height: SQUASH_COURT_FRONT,
          depth: thickness,
        },
      },
      {
        id: "backWall",
        color: plaster,
        shape: {
          type: "box",
          width: SQUASH_COURT_WIDTH + 2 * thickness,
          height: SQUASH_COURT_BACK,
          depth: thickness,
        },
      },
      ...sides.map(
        // Its outline runs from the back of the court (-X) to the front.
        ({ name }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, never> => ({
          id: name,
          color: plaster,
          shape: {
            type: "extrusion",
            outer: [
              { x: -front, y: 0 },
              { x: front, y: 0 },
              { x: front, y: SQUASH_COURT_FRONT },
              { x: -front, y: SQUASH_COURT_BACK },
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
          width: SQUASH_COURT_WIDTH,
          height: SQUASH_COURT_TIN,
          depth: 0.02,
        },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { z: front } },
        child: { part: "frontWall", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: null, offset: { z: -front } },
        child: { part: "backWall", align: { y: "min", z: "max" } },
      },
      ...sides.map(
        ({ name, x }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, never> => ({
          parent: { part: null, offset: { x }, turn: { y: -90 } },
          child: { part: name },
        }),
      ),
      {
        parent: { part: null, offset: { z: front } },
        child: { part: "tin", align: { y: "min", z: "max" } },
      },
    ],
    sites: [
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
        id: "tin",
        kind: "socket",
        at: { part: "tin", align: { y: "max", z: "max" } },
      },
      {
        id: "t",
        kind: "socket",
        at: { part: null, offset: { z: front - SQUASH_COURT_SHORT } },
      },
    ],
    physics: { mass: params.mass, material: "concrete" },
  };
}
