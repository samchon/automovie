import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypePoolEdge } from "../../sport/field/AutoMovieArchetypePoolEdge";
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
  const {
    width,
    freeboard,
    poolDepth,
    ledgeDepth,
    ledgeWidth,
    platformHeight,
    platformSize,
    gripHeight,
    slope,
    mass,
  } = dimensions.values as Readonly<
    Record<AutoMovieArchetypePoolEdge.Dimension, number>
  >;
  const { deck, ledge, slab, recess, grip } = POOL_EDGE_ESTIMATES;
  const wall: number = freeboard + poolDepth;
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
        parent: { part: null, offset: { y: -freeboard - ledgeDepth } },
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
        at: { part: null, offset: { y: -freeboard } },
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
          section: { width: platformSize, depth: platformSize - recess },
          from: { part: null, offset: { z: -(platformSize + recess) / 2 } },
          to: {
            part: "top",
            cast: {
              from: { part: null, offset: { z: -(platformSize + recess) / 2 } },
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
          radius: grip / 2,
          from: {
            part: null,
            offset: {
              x: -platformSize / 2,
              y: gripHeight - freeboard,
              z: -grip / 2,
            },
          },
          to: {
            part: null,
            offset: {
              x: platformSize / 2,
              y: gripHeight - freeboard,
              z: -grip / 2,
            },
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
          offset: { y: platformHeight - freeboard, z: -platformSize / 2 },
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
