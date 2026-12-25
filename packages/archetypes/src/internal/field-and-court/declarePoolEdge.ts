import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypePoolEdge } from "../../models/sport/field/AutoMovieArchetypePoolEdge";
import { touching } from "../contact-surfaces/touching";
import { COURT_COLORS } from "./COURT_COLORS";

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
  const colors = { ...COURT_COLORS.poolEdge, ...params.colors };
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
    name: params.platform ? "starting platform" : "pool edge",
    draw,
    parts: [
      {
        id: "wall",
        color: colors.wall,
        shape: { type: "box", width, height: wall, depth: deck },
      },
      {
        id: "rest-ledge",
        color: colors.wall,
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
      { id: "top", at: { part: null }, width },
      {
        id: "deckFace",
        materialPart: "wall",
        at: { part: "wall", align: { y: "max" } },
        width,
        depth: deck,
      },
      {
        id: "wall",
        materialPart: "wall",
        at: {
          part: "wall",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width,
        depth: wall,
      },
      { id: "edge", at: { part: null }, length: width },
      {
        id: "water",
        at: {
          part: null,
          offset: { y: ({ operator: "*", left: { dimension: "freeboard" }, right: -1 } as const) },
        },
        width,
      },
      {
        id: "restLedge",
        at: { part: "rest-ledge", align: { y: "max", z: "max" } },
        length: width,
      },
    ] satisfies IAutoMovieModelDeclaration.INode<IAutoMovieModelSite<AutoMovieArchetypePoolEdge.Affordance>, AutoMovieArchetypePoolEdge.Dimension>[]),
    physics: { mass, material: "composite", acoustic: "stone" },
  };
  if (!params.platform) return edge;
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
        color: colors.pedestal,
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
        color: colors.platform,
        shape: {
          type: "box",
          width: platformSize,
          height: { dimension: "slab" },
          depth: platformSize,
        },
      },
      {
        id: "backstroke-grip",
        color: colors.grip,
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
    // The upright pedestal ends within the sloped slab.
    fits: [{ parts: ["pedestal", "top"], depth: { dimension: "slab" } }],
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
        at: { part: "top", align: { y: "max" } },
        width: platformSize,
        depth: platformSize,
      },
      {
        id: "backstrokeGrip",
        symmetry: "round",
        at: {
          part: "backstroke-grip",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        aperture: grip,
        length: platformSize,
      },
      {
        id: "face",
        at: { part: "top", align: { y: "max", z: "max" } },
        length: platformSize,
      },
    ]),
  };
}
