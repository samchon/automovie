import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeSword } from "../../weapons/AutoMovieArchetypeSword";
import { CREATE_SWORD_SHAPES_NAMES } from "./CREATE_SWORD_SHAPES_NAMES";
import { CREATE_SWORD_SHAPES_SHAPES } from "./CREATE_SWORD_SHAPES_SHAPES";
import { SWORD_GRIP } from "./SWORD_GRIP";
import { SWORD_GUARD } from "./SWORD_GUARD";
import { SWORD_SEGMENTS } from "./SWORD_SEGMENTS";
import { SWORD_TAPER } from "./SWORD_TAPER";
import { SWORD_THICKNESS } from "./SWORD_THICKNESS";

/**
 * A blade of flat boxes above a guard, a grip and a pommel, balanced at its
 * measured point.
 *
 * The blade's centre line leaves the guard along `+Y` and bends back toward
 * `-Z` as a parabola of `curve`, its chord the blade's length.
 */
export function declareSword(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeSword.Dimension>,
  params: AutoMovieArchetypeSword.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSword.Affordance,
  AutoMovieArchetypeSword.Dimension
> {
  const { bladeLength, bladeWidth, hiltLength, balance, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeSword.Dimension, number>
    >;
  const shape: AutoMovieArchetypeSword.IShape =
    CREATE_SWORD_SHAPES_SHAPES[params.kind];
  const rise: number = Math.sqrt(bladeLength ** 2 - shape.curve ** 2);
  const grip: number = hiltLength - SWORD_GUARD - 2 * shape.pommel;
  const chord = { x: 0, y: rise, z: -shape.curve } as const;
  const middle = { y: rise / 2, z: -shape.curve / 4 } as const;
  const halfway: number = (1 + SWORD_TAPER) / 2;

  const segments = Array.from({ length: SWORD_SEGMENTS }, (_, k: number) => {
    const taper: number =
      1 - ((1 - SWORD_TAPER) * (k + 0.5)) / SWORD_SEGMENTS;
    const out = {
      x: 0,
      y: rise / SWORD_SEGMENTS,
      z: (-shape.curve * (2 * k + 1)) / SWORD_SEGMENTS ** 2,
    };
    return {
      id: `blade-${k + 1}`,
      from: {
        y: (rise * k) / SWORD_SEGMENTS,
        z: -shape.curve * (k / SWORD_SEGMENTS) ** 2,
      },
      out,
      width: SWORD_THICKNESS * taper,
      height: Math.hypot(out.y, out.z),
      depth: bladeWidth * taper,
    };
  });

  return {
    id: params.id,
    name: CREATE_SWORD_SHAPES_NAMES[params.kind],
    dimensions,
    parts: [
      ...segments.map(
        ({ id, width, height, depth }): IAutoMovieModelElement => ({
          id,
          color: "#c9ccd1",
          shape: { type: "box", width, height, depth },
        }),
      ),
      shape.disc
        ? {
            id: "guard",
            color: "#3a3a3a",
            share: shape.hilt[0],
            shape: {
              type: "cylinder",
              radius: shape.guard / 2,
              height: SWORD_GUARD,
            },
          }
        : {
            id: "guard",
            color: "#8a8d91",
            share: shape.hilt[0],
            shape: {
              type: "box",
              width: params.kind === "rapier" ? shape.guard / 2 : 0.012,
              height: SWORD_GUARD,
              depth: shape.guard,
            },
          },
      {
        id: "grip",
        color: "#4a3324",
        share: shape.hilt[1],
        shape: { type: "cylinder", radius: SWORD_GRIP / 2, height: grip },
      },
      {
        id: "pommel",
        color: "#8a8d91",
        share: shape.hilt[2],
        shape: { type: "sphere", radius: shape.pommel },
      },
    ],
    connections: [
      ...segments.map(({ id, from, out }) => ({
        parent: { part: null, offset: from, facing: { out } },
        child: { part: id, align: { y: "min" } } as const,
      })),
      { parent: { part: null }, child: { part: "guard", align: { y: "max" } } },
      {
        parent: { part: "guard", align: { y: "min" } },
        child: { part: "grip", align: { y: "max" } },
      },
      {
        parent: { part: "grip", align: { y: "min" } },
        child: { part: "pommel", align: { y: "max" } },
      },
    ],
    sites: [
      // Taken from the back. The blade leaves the thumb's side, and the little finger's when the grip is reversed.
      ...([
        { id: "grip", along: 1, taken: true },
        { id: "reverseGrip", along: -1, taken: shape.reverse },
      ] as const)
        .filter((hold) => hold.taken)
        .map(
          (
            hold,
          ): IAutoMovieModelSite<AutoMovieArchetypeSword.Affordance> => ({
            id: hold.id,
            kind: "handle",
            symmetry: "none",
            at: {
              part: "grip",
              facing: {
                out: { x: 0, y: 0, z: -1 },
                along: { x: 0, y: hold.along, z: 0 },
              },
            },
            grip: shape.hands === 2 ? "two-hand" : "power",
            aperture: SWORD_GRIP,
            length: grip,
          }),
        ),
      ...([
        { id: "edge", side: 1, sharp: true },
        { id: "falseEdge", side: -1, sharp: shape.double },
      ] as const)
        .filter((edge) => edge.sharp)
        .map(
          (
            edge,
          ): IAutoMovieModelSite<AutoMovieArchetypeSword.Affordance> => ({
            id: edge.id,
            kind: "ledge",
            direction: "normal",
            at: {
              part: null,
              offset: {
                y: middle.y,
                z: middle.z + (edge.side * bladeWidth * halfway) / 2,
              },
              facing: { out: { x: 0, y: 0, z: edge.side }, along: chord },
            },
            length: bladeLength,
          }),
        ),
      {
        id: "flat",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          offset: { x: (SWORD_THICKNESS * halfway) / 2, ...middle },
          facing: { out: { x: 1, y: 0, z: 0 }, along: chord },
        },
        width: bladeLength,
        depth: bladeWidth * halfway,
      },
      {
        id: "point",
        kind: "surface",
        direction: "along",
        at: {
          part: null,
          offset: { y: rise, z: -shape.curve },
          facing: { out: chord, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ],
    physics: {
      mass,
      material: "composite",
      acoustic: "metal",
      balance: {
        at: { part: null, offset: { y: balance } },
        against: ["guard", "grip", "pommel"],
      },
    },
  };
}
