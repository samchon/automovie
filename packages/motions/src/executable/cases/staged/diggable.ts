import { type AutoMovieArchetypeContact, AutoMovieArchetypeLocalFrame, AutoMovieArchetypePart } from "@automovie/archetypes";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMoviePartFixed,
  IAutoMoviePartModel,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
  IAutoMovieStagingLayer,
} from "@automovie/interface";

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
    id,
    width: high - low,
    height: depth,
    depth: far - near,
    center: { x: (low + high) / 2, y: top - depth / 2, z: (near + far) / 2 },
  });
  const boxes = [
    box("bottom", [-REACH, REACH], [-REACH, REACH], -depth),
    box("left", [half.x, REACH], [-REACH, REACH], 0), box("right", [-REACH, -half.x], [-REACH, REACH], 0),
    box("far", [-half.x, half.x], [half.z, REACH], 0), box("near", [-half.x, half.x], [-REACH, -half.z], 0),
  ];
  const identity = (x: number, y: number, z: number): AutoMovieArchetypeContact.Site["frame"] =>
    AutoMovieArchetypeLocalFrame.turns([x, y, z], []);
  const surface = { type: "rectangle", width: 2 * half.x, depth: 2 * half.z } as const;
  const rootPorts: Record<string, IAutoMoviePartPort> = Object.fromEntries(boxes.map((b) => [
    b.id,
    { frame: identity(b.center.x, b.center.y, b.center.z), accepts: "support" as const },
  ]));
  const rootSites: Record<string, AutoMovieArchetypeContact.Site> = {
    hole: { frame: identity(0, -depth, 0), surface },
    level: { frame: identity(0, 0, 0), surface },
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    root: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(rootPorts, rootSites)),
    ...Object.fromEntries(boxes.map((b) => [
      b.id,
      AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          shape: { type: "box", width: b.width, height: b.height, depth: b.depth },
          color: "#4a3527",
          weight: { type: "density", kgPerM3: 500 },
        },
        ports: { origin: { frame: identity(0, 0, 0), accepts: "base" } },
      })),
    ])),
  };
  const joins: Record<string, IAutoMoviePartFixed> = Object.fromEntries(boxes.map((b) => [
    b.id,
    AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", b.id), AutoMovieArchetypePart.ref(b.id, "origin")),
  ]));
  const declaration: IAutoMoviePartModel = AutoMovieArchetypePart.model("earth", AutoMovieArchetypePart.use(AutoMovieArchetypePart.assemble({
    base: "root",
    uses,
    joins,
    sites: {
      hole: AutoMovieArchetypePart.ref("root", "hole"),
      level: AutoMovieArchetypePart.ref("root", "level"),
    },
  })), here());
  const { body, ...model } = placeModel({ declaration, at: { ...at, y: 0 }, fixed: true });
  // The slope of its rim lies below the ground beside the hole.
  const radius: number = AutoMovieGeometryMath.hypot(half.x, half.z) + depth / AutoMovieGeometryMath.tan((LAID.earth.repose * Math.PI) / 180);
  return {
    ...model, body: {
      ...body, layers: [
        { ...LAID.earth, id: "loose", on: "hole", parts: ["bottom:bottom"], patches: [{ depth, within: { site: "hole", radius } }], by: by.map((tool) => ({ body: tool })), lays: fills },
        { ...LAID.earth, id: "heap", on: "level", parts: ["left:left", "right:right", "far:far", "near:near"], lays: heap },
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
