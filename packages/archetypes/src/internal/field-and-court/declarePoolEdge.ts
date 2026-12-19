import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelLaw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypePoolEdge } from "../../models/sport/field/AutoMovieArchetypePoolEdge";
import { POOL_EDGE_ESTIMATES } from "./POOL_EDGE_ESTIMATES";

/**
 * A length of end wall with its deck at Y = 0, a rest ledge under the water
 * and, for a starting platform, a sloped slab on a pedestal with a backstroke
 * grip.
 */
export function declarePoolEdge(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypePoolEdge.Dimension,
    { kind: AutoMovieArchetypePoolEdge.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePoolEdge.Affordance,
  AutoMovieArchetypePoolEdge.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypePoolEdge.Dimension, number>
  >;
  const { width, ledgeWidth, platformSize, slope, mass } = values;
  const { deck, ledge, slab, recess, grip } = POOL_EDGE_ESTIMATES;
  /** A sum of drawn figures and constants, in metres. */
  const sum = (
    ...terms: IAutoMovieModelLaw.ITerm<AutoMovieArchetypePoolEdge.Dimension>[]
  ): number => AutoMovieCoreModelCompiler.derive({ terms }, values);
  const wall: number = sum(
    { factor: 1, powers: { freeboard: 1 } },
    { factor: 1, powers: { poolDepth: 1 } },
  );
  // The rest ledge hangs its drawn depth under the water.
  const rest: number = sum(
    { factor: -1, powers: { freeboard: 1 } },
    { factor: -1, powers: { ledgeDepth: 1 } },
  );
  const edge: IAutoMovieModelDeclaration<
    AutoMovieArchetypePoolEdge.Affordance,
    AutoMovieArchetypePoolEdge.Dimension
  > = {
    id,
    name:
      dimensions.choices.kind === "deckEdge"
        ? "pool edge"
        : "starting platform",
    dimensions,
    parts: [
      {
        id: "wall",
        color: "#d9dcd6",
        shape: { type: "box", width, height: wall, depth: deck },
      },
      {
        id: "rest-ledge",
        color: "#d9dcd6",
        shape: { type: "box", width, height: ledge, depth: ledgeWidth },
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "wall", align: { y: "max", z: "max" } },
      },
      {
        parent: { part: null, offset: { y: rest } },
        child: { part: "rest-ledge", align: { y: "max", z: "min" } },
      },
    ],
    sites: [
      { id: "deck", kind: "surface", at: { part: null }, width },
      {
        id: "deckFace",
        kind: "surface",
        materialPart: "wall",
        at: { part: "wall", align: { y: "max" } },
        width,
        depth: deck,
      },
      {
        id: "wall",
        kind: "surface",
        materialPart: "wall",
        at: {
          part: "wall",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width,
        depth: wall,
      },
      { id: "edge", kind: "ledge", at: { part: null }, length: width },
      {
        id: "water",
        kind: "surface",
        at: {
          part: null,
          offset: { y: sum({ factor: -1, powers: { freeboard: 1 } }) },
        },
        width,
      },
      {
        id: "restLedge",
        kind: "ledge",
        at: { part: "rest-ledge", align: { y: "max", z: "max" } },
        length: width,
      },
    ] satisfies IAutoMovieModelSite<AutoMovieArchetypePoolEdge.Affordance>[],
    physics: { mass, material: "composite", acoustic: "stone" },
  };
  if (dimensions.choices.kind === "deckEdge") return edge;
  // The pedestal reaches back from the recess to the platform's own depth.
  const sole: number = sum(
    { factor: 1, powers: { platformSize: 1 } },
    { factor: -recess },
  );
  const behind: number = sum(
    { factor: -0.5, powers: { platformSize: 1 } },
    { factor: -recess / 2 },
  );
  const centre: number = sum({ factor: -0.5, powers: { platformSize: 1 } });
  const side: number = sum({ factor: 0.5, powers: { platformSize: 1 } });
  const hand: number = sum(
    { factor: 1, powers: { gripHeight: 1 } },
    { factor: -1, powers: { freeboard: 1 } },
  );
  const gripRadius: number = sum({ factor: 0.5 * grip });
  const rise: number = sum(
    { factor: 1, powers: { platformHeight: 1 } },
    { factor: -1, powers: { freeboard: 1 } },
  );
  return {
    ...edge,
    parts: [
      ...edge.parts,
      {
        // Set back from the wall's line, up to the slab above its own middle.
        id: "pedestal",
        color: "#e7e9ec",
        shape: {
          type: "strut",
          section: { width: platformSize, depth: sole },
          from: { part: null, offset: { z: behind } },
          to: {
            part: "top",
            cast: {
              from: { part: null, offset: { z: behind } },
              toward: { x: 0, y: 1, z: 0 },
            },
          },
        },
      },
      {
        id: "top",
        color: "#3a6ea5",
        shape: {
          type: "box",
          width: platformSize,
          height: slab,
          depth: platformSize,
        },
      },
      {
        id: "backstroke-grip",
        color: "#b9bec4",
        shape: {
          type: "strut",
          radius: gripRadius,
          from: {
            part: null,
            offset: { x: centre, y: hand, z: -gripRadius },
          },
          to: {
            part: null,
            offset: { x: side, y: hand, z: -gripRadius },
          },
        },
      },
    ],
    connections: [
      ...(edge.connections ?? []),
      {
        // The middle of the top lies at the platform's height, half its size
        // behind the wall's line, and slopes down toward the water.
        parent: {
          part: null,
          offset: { y: rise, z: centre },
          turn: { x: slope },
        },
        child: { part: "top", align: { y: "max" } },
      },
    ],
    sites: [
      ...(edge.sites ?? []),
      {
        id: "platform",
        kind: "surface",
        at: { part: "top", align: { y: "max" } },
        width: platformSize,
        depth: platformSize,
      },
      {
        id: "backstrokeGrip",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "backstroke-grip",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        grip: "power",
        length: platformSize,
      },
      {
        id: "front",
        kind: "ledge",
        at: { part: "top", align: { y: "max", z: "max" } },
        length: platformSize,
      },
    ],
  };
}
