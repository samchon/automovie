import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
} from "@automovie/interface";

import type { AutoMovieArchetypeOverheadBin } from "../../models/architecture/interior/AutoMovieArchetypeOverheadBin";
import { OVERHEAD_BIN_UNITS } from "./OVERHEAD_BIN_UNITS";

type Dimension = AutoMovieArchetypeOverheadBin.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const LENGTH: IAutoMovieModelLimit<Dimension> = {
  required: true,
  unit: "m",
  minimum: 0,
  maximum: null,
  open: "minimum",
  source: "Positive authored length of the bin.",
};

const SHELL: string = "#e4e2dc";

/** An open-fronted shell with a lifting door and a push latch. */
export function createOverheadBinArchetype(
  params: AutoMovieArchetypeOverheadBin.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeOverheadBin.Affordance, Dimension> {
  const { location, id, ...fixed } = params;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const depth = { dimension: "depth" } as const;
  const wall = { dimension: "wall" } as const;
  const inner: Value = {
    operator: "-",
    left: height,
    right: { operator: "*", left: 2, right: wall },
  };
  const innerWidth: Value = {
    operator: "-",
    left: width,
    right: { operator: "*", left: 2, right: wall },
  };
  const behind: Value = { operator: "-", left: depth, right: wall };
  return {
    type: "model",
    location,
    id: id ?? "overheadBin",
    name: "overhead luggage bin",
    draw: {
      family: "overheadBin",
      units: OVERHEAD_BIN_UNITS,
      seed,
      fixed,
      limits: {
        width: LENGTH,
        height: LENGTH,
        depth: LENGTH,
        wall: LENGTH,
        mountHeight: LENGTH,
        latchWidth: LENGTH,
        latchHeight: LENGTH,
        latchDepth: LENGTH,
        latchTravel: LENGTH,
        latchRise: LENGTH,
        mass: { ...LENGTH, unit: "kg", source: "Weigh the empty bin." },
      },
      constraints: [
        {
          terms: { height: 1, wall: -2 },
          minimum: 0,
          reason: "The shell leaves room between its floor and top.",
        },
        {
          terms: { width: 1, wall: -2, latchWidth: -1 },
          minimum: 0,
          reason: "The latch fits on the door between the end walls.",
        },
        {
          terms: { height: 1, latchRise: -1, latchHeight: -1 },
          minimum: 0,
          reason: "The latch sits on the door.",
        },
        {
          terms: { latchDepth: 1, latchTravel: -1 },
          minimum: 0,
          reason: "A pressed latch stays proud of the door.",
        },
      ],
    },
    parts: [
      { id: "floor", shape: { type: "box", width, height: wall, depth }, color: SHELL },
      { id: "top", shape: { type: "box", width, height: wall, depth }, color: SHELL },
      {
        id: "back",
        shape: { type: "box", width, height: inner, depth: wall },
        color: SHELL,
      },
      {
        id: "end-left",
        shape: { type: "box", width: wall, height: inner, depth: behind },
        color: SHELL,
      },
      {
        id: "end-right",
        shape: { type: "box", width: wall, height: inner, depth: behind },
        color: SHELL,
      },
      {
        id: "door",
        shape: { type: "box", width, height, depth: wall },
        color: "#d6d3cc",
      },
      {
        id: "latch",
        shape: {
          type: "box",
          width: { dimension: "latchWidth" },
          height: { dimension: "latchHeight" },
          depth: { dimension: "latchDepth" },
        },
        color: "#7a7f86",
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: { dimension: "mountHeight" } } },
        child: { part: "floor", align: { y: "min" } },
      },
      {
        parent: { part: "floor", align: { y: "max", z: "min" } },
        child: { part: "back", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "floor", align: { x: "max", y: "max", z: "max" } },
        child: { part: "end-left", align: { x: "max", y: "min", z: "max" } },
      },
      {
        parent: { part: "floor", align: { x: "min", y: "max", z: "max" } },
        child: { part: "end-right", align: { x: "min", y: "min", z: "max" } },
      },
      {
        parent: { part: "back", align: { y: "max", z: "min" } },
        child: { part: "top", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: "top", align: { y: "max", z: "max" } },
        child: { part: "door", align: { y: "max", z: "min" } },
      },
      {
        parent: {
          part: "door",
          align: { y: "min", z: "max" },
          offset: { y: { dimension: "latchRise" } },
        },
        child: { part: "latch", align: { y: "min", z: "min" } },
      },
    ],
    joints: [
      {
        id: "doorHinge",
        kind: "hinge",
        at: {
          part: "door",
          align: { y: "max", z: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: -1, z: 0 } },
        },
        travel: 100,
        carries: ["door"],
        rides: null,
      },
      {
        id: "latch",
        kind: "button",
        at: {
          part: "latch",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: { dimension: "latchTravel" },
        carries: ["latch"],
        rides: "doorHinge",
      },
    ],
    sites: [
      {
        id: "opening",
        kind: "aperture",
        at: { part: "floor", align: { y: "max", z: "max" } },
        width: innerWidth,
        height: inner,
      },
      {
        id: "shelfSurface",
        kind: "surface",
        at: { part: "floor", align: { y: "max" } },
        width: innerWidth,
        depth: behind,
      },
    ],
    physics: { mass: { dimension: "mass" }, material: "composite", acoustic: "plastic" },
  };
}
