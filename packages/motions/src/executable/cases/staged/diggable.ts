import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieModelDeclaration, IAutoMovieStagingLayer } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { LAID } from "./LAID";

/** Metres of the ground that is drawn on each side of the middle of a hole. */
const REACH: number = 1.5;

/**
 * The ground around a place that is dug, level with that of the stage. Loose earth fills a hole in it, and tools take the
 * earth out where they pass.
 */
export function diggable({ at, half, depth, by, heap, fills = [] }: diggable.IPlace): IPlacedModel {
  const box = (id: string, [low, high]: readonly [number, number], [near, far]: readonly [number, number], top: number) => ({
    part: { id, color: "#4a3527", shape: { type: "box" as const, width: high - low, height: depth, depth: far - near } },
    connection: { parent: { part: null, offset: { x: (low + high) / 2, y: top, z: (near + far) / 2 } }, child: { part: id, align: { y: "max" as const } } },
  });
  const boxes = [
    box("bottom", [-REACH, REACH], [-REACH, REACH], -depth),
    box("left", [half.x, REACH], [-REACH, REACH], 0), box("right", [-REACH, -half.x], [-REACH, REACH], 0),
    box("far", [-half.x, half.x], [half.z, REACH], 0), box("near", [-half.x, half.x], [-REACH, -half.z], 0),
  ];
  const surface = { type: "rectangle", width: 2 * half.x, depth: 2 * half.z } as const;
  const declaration: IAutoMovieModelDeclaration = {
    type: "model", location: here(), id: "earth", name: "ground with loose earth", draw: { family: "ground", units: {} },
    parts: boxes.map(({ part }) => part), connections: boxes.map(({ connection }) => connection),
    sites: [{ id: "hole", at: { part: null, offset: { y: -depth } }, surface }, { id: "level", at: { part: null }, surface }],
    physics: null,
  };
  const { body, ...model } = placeModel({ declaration, at: { ...at, y: 0 }, fixed: true });
  // The slope of its rim lies below the ground beside the hole.
  const radius: number = AutoMovieGeometryMath.hypot(half.x, half.z) + depth / AutoMovieGeometryMath.tan((LAID.earth.repose * Math.PI) / 180);
  return {
    ...model, body: {
      ...body, layers: [
        { ...LAID.earth, id: "loose", on: "hole", parts: ["bottom"], patches: [{ depth, within: { site: "hole", radius } }], by: by.map((tool) => ({ body: tool })), lays: fills },
        { ...LAID.earth, id: "heap", on: "level", parts: ["left", "right", "far", "near"], lays: heap },
      ],
    },
  };
}
export namespace diggable {
  /** Where one digs, and where the earth goes. */
  export interface IPlace {
    /** The middle of the hole. */
    readonly at: { readonly x: number; readonly z: number };

    /** Half its metres from side to side and ahead. */
    readonly half: { readonly x: number; readonly z: number };

    /** Metres down to which it can be dug. */
    readonly depth: number;

    /** The things that take earth out. */
    readonly by: readonly string[];

    /** What is laid beside the hole. */
    readonly heap: readonly IAutoMovieStagingLayer.ILay[];

    /** What is brought back into it. Nothing when absent. */
    readonly fills?: readonly IAutoMovieStagingLayer.ILay[];
  }
}
