import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";
import type { AutoMovieArchetypeToilet } from "../../models/architecture/interior/AutoMovieArchetypeToilet";
import { SANITARY_CONSTRUCTION_CHINA as CHINA } from "./SANITARY_CONSTRUCTION_CHINA";
import { SANITARY_CONSTRUCTION_LIFT as LIFT } from "./SANITARY_CONSTRUCTION_LIFT";
import { drawSanitary } from "./drawSanitary";

/** How far the tank stands off the wall, metres, as the Kohler K-3999 sheet sets it. */
const OFF: number = 0.019;

/** A wall-backed toilet with a forward-facing seat and a lowering lid. */
export function createToiletArchetype(
  params: AutoMovieArchetypeToilet.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeToilet.Affordance,
  AutoMovieArchetypeSanitary.Dimension
> {
  const seat = { dimension: "seat" } as const;
  const width = { dimension: "width" } as const;
  const length = { dimension: "length" } as const;
  const seatDepth = { dimension: "seatDepth" } as const;
  const tankWidth = { dimension: "tankWidth" } as const;
  const tankDepth = { dimension: "tankDepth" } as const;
  const tankTop = { dimension: "tankTop" } as const;
  const mass = { dimension: "mass" } as const;
  const { ring, lid, openingWidth, openingDepth } = params;
  const bowl = { operator: "-", left: seat, right: ring } as const;
  const outer = {
    x: { operator: "*", left: 0.5, right: width },
    z: { operator: "*", left: 0.5, right: seatDepth },
  } as const;
  const inner = { x: openingWidth / 2, z: openingDepth / 2 };
  return {
    type: "model",
    id: params.id ?? "toilet",
    location: params.location,
    name: "toilet",
    draw: drawSanitary("toilet", params, seed),
    parts: [
      {
        id: "bowl",
        shape: {
          type: "box",
          width,
          height: bowl,
          depth: { operator: "-", left: length, right: OFF },
        },
        color: CHINA,
      },
      {
        id: "ring",
        shape: {
          type: "loft",
          closed: true,
          outer: [0, ring].map((y) => ({ y, radius: outer, segments: 32 })),
          inner: [0, ring].map((y) => ({ y, radius: inner, segments: 32 })),
        },
        color: CHINA,
      },
      {
        id: "lid",
        shape: { type: "box", width, height: seatDepth, depth: lid },
        color: CHINA,
      },
      {
        id: "tank",
        shape: {
          type: "box",
          width: tankWidth,
          height: { operator: "-", left: tankTop, right: bowl },
          depth: tankDepth,
        },
        color: CHINA,
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { z: OFF } },
        child: { part: "bowl", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "bowl", align: { y: "max", z: "max" } },
        child: { part: "ring", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: "ring", align: { y: "max", z: "min" } },
        child: { part: "lid", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: "bowl", align: { y: "max", z: "min" } },
        child: { part: "tank", align: { y: "min", z: "min" } },
      },
    ],
    joints: [
      {
        id: "lid",
        kind: "hinge",
        at: {
          part: "ring",
          align: { y: "max", z: "min" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        carries: ["lid"],
        travel: LIFT,
      },
    ],
    sites: [
      {
        id: "seat",
        kind: "seat",
        at: { part: "ring", align: { y: "max", z: "max" } },
        width,
        depth: seatDepth,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
