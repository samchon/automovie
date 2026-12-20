import type {
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeBathtub } from "../../models/architecture/interior/AutoMovieArchetypeBathtub";
import type { AutoMovieArchetypeSanitary } from "../../models/architecture/interior/AutoMovieArchetypeSanitary";
import { SANITARY_CONSTRUCTION_CHINA as CHINA } from "./SANITARY_CONSTRUCTION_CHINA";
import { drawSanitary } from "./drawSanitary";

/** A wall-backed bathtub with a front rim and a well floor. */
export function createBathtubArchetype(
  params: AutoMovieArchetypeBathtub.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBathtub.Affordance,
  AutoMovieArchetypeSanitary.Dimension
> {
  const rim = { dimension: "rim" } as const;
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const wellDepth = { dimension: "wellDepth" } as const;
  const wellLength = { dimension: "wellLength" } as const;
  const wellWidth = { dimension: "wellWidth" } as const;
  const mass = { dimension: "mass" } as const;
  const end = { operator: "*", left: 0.5, right: { operator: "-", left: length, right: wellLength } } as const;
  const side = { operator: "*", left: 0.5, right: { operator: "-", left: width, right: wellWidth } } as const;
  const floor = { operator: "-", left: rim, right: wellDepth } as const;
  const sitting = { operator: "*", left: 0.5, right: wellLength } as const;
  return {
    type: "model",
    id: params.id ?? "bathtub",
    location: params.location,
    name: "bath",
    draw: drawSanitary("bathtub", params, seed),
    parts: [
      {
        id: "floor",
        shape: {
          type: "box",
          width: length,
          height: floor,
          depth: width,
        },
        color: CHINA,
      },
      {
        id: "back",
        shape: { type: "box", width: length, height: wellDepth, depth: side },
        color: CHINA,
      },
      {
        id: "apron",
        shape: { type: "box", width: length, height: wellDepth, depth: side },
        color: CHINA,
      },
      {
        id: "end-left",
        shape: {
          type: "box",
          width: end,
          height: wellDepth,
          depth: wellWidth,
        },
        color: CHINA,
      },
      {
        id: "end-right",
        shape: {
          type: "box",
          width: end,
          height: wellDepth,
          depth: wellWidth,
        },
        color: CHINA,
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "floor", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "floor", align: { y: "max", z: "min" } },
        child: { part: "back", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "floor", align: { y: "max", z: "max" } },
        child: { part: "apron", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: "floor", align: { x: "max", y: "max" } },
        child: { part: "end-left", align: { x: "max", y: "min" } },
      },
      {
        parent: { part: "floor", align: { x: "min", y: "max" } },
        child: { part: "end-right", align: { x: "min", y: "min" } },
      },
    ],
    sites: [
      {
        id: "rim",
        kind: "ledge",
        at: { part: "apron", align: { y: "max", z: "max" } },
        length,
      },
      {
        id: "edge",
        kind: "ledge",
        at: { part: "apron", align: { y: "max", z: "max" } },
        length,
      },
      {
        id: "top",
        kind: "surface",
        at: { part: "apron", align: { y: "max" } },
        width: length,
        depth: side,
      },
      {
        id: "bottom",
        kind: "surface",
        at: { part: "floor", align: { y: "max" } },
        width: wellLength,
        depth: wellWidth,
      },
      {
        id: "seat",
        kind: "seat",
        at: {
          part: "floor",
          align: { y: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        depth: sitting,
        width: wellWidth,
        back: wellDepth,
      },
      {
        id: "backrest",
        kind: "surface",
        at: {
          part: "end-right",
          align: { x: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        width: wellWidth,
        depth: wellDepth,
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
