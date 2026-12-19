import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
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
  dimensions: IAutoMovieModelDimensions<never>,
  id: string | undefined,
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
    { name: "nearLeft", x: -side, z: -end, run: 2, inner: "max", back: "min" },
    { name: "nearRight", x: side, z: -end, run: 2, inner: "min", back: "min" },
    { name: "farLeft", x: -side, z: end, run: -2, inner: "max", back: "max" },
    { name: "farRight", x: side, z: end, run: -2, inner: "min", back: "max" },
  ] as const;
  return {
    id,
    name: "padel court",
    dimensions,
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
        ({ name }): IAutoMovieModelElement => ({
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
      ...sides.flatMap(({ name }): IAutoMovieModelElement[] => [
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
        ({ name, z, face }): IAutoMovieModelConnection => ({
          parent: { part: null, offset: { z } },
          child: { part: name, align: { y: "min", z: face } },
        }),
      ),
      ...sides.flatMap(
        ({ name, x, z, run, inner, back }): IAutoMovieModelConnection[] => [
          {
            parent: { part: null, offset: { x, z } },
            child: {
              part: `${name}High`,
              align: { x: inner, y: "min", z: back },
            },
          },
          {
            parent: { part: null, offset: { x, z: z + run } },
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
    // A built court's nominal assembly mass; it never moves.
    physics: { mass: 8000, material: "glass" },
  };
}
