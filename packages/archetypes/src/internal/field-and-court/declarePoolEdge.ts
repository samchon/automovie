import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypePoolEdge } from "../../models/sport/field/AutoMovieArchetypePoolEdge";
import { touching } from "../contact-surfaces/touching";
import { POOL_EDGE_SLAB } from "./POOL_EDGE_SLAB";

/**
 * A length of end wall with its deck at Y = 0, a rest ledge under the water
 * and, for a starting platform, a sloped slab on a pedestal with a backstroke
 * grip.
 */
export function declarePoolEdge(
  draw: IAutoMovieModelDraw<AutoMovieArchetypePoolEdge.Dimension>,
  params: AutoMovieArchetypePoolEdge.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypePoolEdge.Affordance,
  AutoMovieArchetypePoolEdge.Dimension
> {
  const width = { dimension: "width" } as const;
  const ledgeWidth = { dimension: "ledgeWidth" } as const;
  const platformSize = { dimension: "platformSize" } as const;
  const slope = { dimension: "slope" } as const;
  const mass = { dimension: "mass" } as const;
  const deck = { dimension: "deck" } as const;
  const ledge = { dimension: "ledge" } as const;
  const grip = { dimension: "grip" } as const;
  const wall = ({
    operator: "+",
    left: { dimension: "freeboard" },
    right: { dimension: "poolDepth" },
  } as const);
  // The rest ledge hangs its drawn depth under the water.
  const rest = ({
    operator: "+",
    left: { operator: "*", left: { dimension: "freeboard" }, right: -1 },
    right: { operator: "*", left: { dimension: "ledgeDepth" }, right: -1 },
  } as const);
  const edge: IAutoMovieModelDeclaration<
    AutoMovieArchetypePoolEdge.Affordance,
    AutoMovieArchetypePoolEdge.Dimension
  > = {
    type: "model",
    location: params.location,
    id: params.id ?? "poolEdge",
    name:
      (params.kind) === "deckEdge"
        ? "pool edge"
        : "starting platform",
    draw,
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
    sites: touching([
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
          offset: { y: ({ operator: "*", left: { dimension: "freeboard" }, right: -1 } as const) },
        },
        width,
      },
      {
        id: "restLedge",
        kind: "ledge",
        at: { part: "rest-ledge", align: { y: "max", z: "max" } },
        length: width,
      },
    ] satisfies IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypePoolEdge.Affordance>, AutoMovieArchetypePoolEdge.Dimension>[]),
    physics: { mass, material: "composite", acoustic: "stone" },
  };
  if ((params.kind) === "deckEdge") return edge;
  // The pedestal stands the hand's room behind the bar and reaches back to the
  // platform's own depth.
  const setback = {
    operator: "+",
    left: grip,
    right: { dimension: "handRoom" },
  } as const;
  const sole = { operator: "-", left: platformSize, right: setback } as const;
  const behind = {
    operator: "*",
    left: -0.5,
    right: { operator: "+", left: platformSize, right: setback },
  } as const;
  const centre = ({
    operator: "*",
    left: { dimension: "platformSize" },
    right: -0.5,
  } as const);
  const side = ({
    operator: "*",
    left: { dimension: "platformSize" },
    right: 0.5,
  } as const);
  const hand = ({
    operator: "+",
    left: { dimension: "gripHeight" },
    right: { operator: "*", left: { dimension: "freeboard" }, right: -1 },
  } as const);
  const gripRadius = { operator: "*", left: 0.5, right: grip } as const;
  const barLine = { operator: "*", left: -0.5, right: grip } as const;
  const rise = ({
    operator: "+",
    left: { dimension: "platformHeight" },
    right: { operator: "*", left: { dimension: "freeboard" }, right: -1 },
  } as const);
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
          height: params.slab ?? POOL_EDGE_SLAB,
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
            offset: { x: centre, y: hand, z: barLine },
          },
          to: {
            part: null,
            offset: { x: side, y: hand, z: barLine },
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
    relations: [{ type: "apart", things: ["backstroke-grip"], from: ["top"] }],
    sites: touching([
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
        aperture: grip,
        length: platformSize,
      },
      {
        id: "front",
        kind: "ledge",
        at: { part: "top", align: { y: "max", z: "max" } },
        length: platformSize,
      },
    ]),
  };
}
