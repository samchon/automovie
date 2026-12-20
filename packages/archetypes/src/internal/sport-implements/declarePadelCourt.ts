import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypePadelCourt } from "../../models/sport/court/AutoMovieArchetypePadelCourt";
import { PADEL_COURT_LENGTH } from "./PADEL_COURT_LENGTH";
import { PADEL_COURT_NET } from "./PADEL_COURT_NET";
import { PADEL_COURT_STEP } from "./PADEL_COURT_STEP";
import { PADEL_COURT_WALL } from "./PADEL_COURT_WALL";
import { PADEL_COURT_WIDTH } from "./PADEL_COURT_WIDTH";

/**
 * A net across the middle, a glass back wall at each end, and beside it on each
 * side a high panel and then a lower one.
 */
export function declarePadelCourt(
  draw: IAutoMovieModelDraw<never>,
  params: AutoMovieArchetypePadelCourt.IParams,
): IAutoMovieModelDeclaration<AutoMovieArchetypePadelCourt.Affordance, never> {
  const sheet: number = 0.012;
  const glass: string = "#cfe3ea";
  const end: number = PADEL_COURT_LENGTH / 2;
  const side: number = PADEL_COURT_WIDTH / 2;
  // Each wall touches the playing area with the face turned toward it.
  const backs = [
    { name: "nearBackWall", z: -end, face: "max" },
    { name: "farBackWall", z: end, face: "min" },
  ] as const;
  const sides = [
    { name: "nearLeft", x: -side, z: -end, inner: "max", back: "min", front: "max" },
    { name: "nearRight", x: side, z: -end, inner: "min", back: "min", front: "max" },
    { name: "farLeft", x: -side, z: end, inner: "max", back: "max", front: "min" },
    { name: "farRight", x: side, z: end, inner: "min", back: "max", front: "min" },
  ] as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "padelCourt",
    name: "padel court",
    draw,
    parts: [
      {
        id: "net",
        color: "#202020",
        shape: {
          type: "box",
          width: PADEL_COURT_WIDTH,
          height: PADEL_COURT_NET,
          depth: 0.004,
        },
      },
      ...backs.map(
        ({ name }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, never> => ({
          id: name,
          color: glass,
          shape: {
            type: "box",
            width: PADEL_COURT_WIDTH,
            height: PADEL_COURT_WALL,
            depth: sheet,
          },
        }),
      ),
      ...sides.flatMap(({ name }): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, never>[] => [
        {
          id: `${name}High`,
          color: glass,
          shape: {
            type: "box",
            width: sheet,
            height: PADEL_COURT_WALL,
            depth: 2,
          },
        },
        {
          id: `${name}Low`,
          color: glass,
          shape: {
            type: "box",
            width: sheet,
            height: PADEL_COURT_STEP,
            depth: 2,
          },
        },
      ]),
    ],
    connections: [
      { parent: { part: null }, child: { part: "net", align: { y: "min" } } },
      ...backs.map(
        ({ name, z, face }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, never> => ({
          parent: { part: null, offset: { z } },
          child: { part: name, align: { y: "min", z: face } },
        }),
      ),
      ...sides.flatMap(
        ({ name, x, z, inner, back, front }): IAutoMovieModelDeclaration.INode<IAutoMovieModelConnection, never>[] => [
          {
            parent: { part: null, offset: { x, z } },
            child: {
              part: `${name}High`,
              align: { x: inner, y: "min", z: back },
            },
          },
          {
            // The lower panel follows on from the high one's far end.
            parent: {
              part: `${name}High`,
              align: { x: inner, y: "min", z: front },
            },
            child: {
              part: `${name}Low`,
              align: { x: inner, y: "min", z: back },
            },
          },
        ],
      ),
    ],
    sites: [
      { id: "net", kind: "socket", at: { part: "net", align: { y: "max" } } },
      { id: "end", kind: "socket", at: { part: null, offset: { z: -end } } },
      { id: "far", kind: "socket", at: { part: null, offset: { z: end } } },
    ],
    physics: { mass: params.mass, material: "glass" },
  };
}
