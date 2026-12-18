import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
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
 * The blade leaves the guard along `+Y` and bends back toward `-Z` by the kind's
 * `curve`. Its length is the straight distance from the guard to the point.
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
  const grip: number = AutoMovieCoreModelCompiler.derive(
    {
      terms: [
        { factor: 1, powers: { hiltLength: 1 } },
        { factor: -(SWORD_GUARD + 2 * shape.pommel) },
      ],
    },
    { hiltLength },
  );
  // The blade's mean width, and its half, where an edge lies.
  const width: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: (1 + SWORD_TAPER) / 2, powers: { bladeWidth: 1 } }] },
    { bladeWidth },
  );
  const half: number = AutoMovieCoreModelCompiler.derive(
    { terms: [{ factor: 0.5, powers: { width: 1 } }] },
    { width },
  );

  return {
    id: params.id,
    name: CREATE_SWORD_SHAPES_NAMES[params.kind],
    dimensions,
    parts: [
      {
        id: "blade",
        color: "#c9ccd1",
        shape: {
          type: "bar",
          length: bladeLength,
          bend: shape.curve,
          width: SWORD_THICKNESS,
          depth: bladeWidth,
          taper: SWORD_TAPER,
          segments: SWORD_SEGMENTS,
        },
      },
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
      {
        parent: {
          part: null,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        child: { part: "blade", station: { at: 0 } },
      },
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
              part: "blade",
              station: { at: 0.5 },
              axes: "model",
              offset: { z: edge.side * half },
              facing: {
                out: { x: 0, y: 0, z: edge.side },
                along: { x: 0, y: 1, z: 0 },
              },
            },
            length: bladeLength,
          }),
        ),
      {
        id: "flat",
        kind: "surface",
        direction: "normal",
        at: { part: "blade", station: { at: 0.5, angle: 0 } },
        width: bladeLength,
        depth: width,
      },
      {
        id: "point",
        kind: "surface",
        direction: "along",
        at: {
          part: "blade",
          station: { at: 1 },
          facing: { out: { x: 0, y: 1, z: 0 } },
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
