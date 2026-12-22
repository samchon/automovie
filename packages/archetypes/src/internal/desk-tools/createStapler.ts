import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDeskTools } from "../../models/props/household/AutoMovieArchetypeDeskTools";
import { authoredLimits } from "../household-geometry/authoredLimits";
import { difference } from "../household-geometry/difference";
import { quantity } from "../household-geometry/quantity";
import { scaled } from "../household-geometry/scaled";
import { sum } from "../household-geometry/sum";
import { DESK_TOOLS_UNITS } from "./DESK_TOOLS_UNITS";

type Dimension = AutoMovieArchetypeDeskTools.Dimension;
type Affordance = AutoMovieArchetypeDeskTools.Affordance;

/** A stapler on its base, its mouth toward `+Z` and its hinge at the back. */
export function createStapler(
  params: AutoMovieArchetypeDeskTools.IStaplerParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, ...fixed } = params;
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const base = quantity<Dimension>("baseHeight");
  const arm = quantity<Dimension>("armHeight");
  const throat = quantity<Dimension>("throatHeight");
  const open = sum<Dimension>(base, throat);
  const halfLength = scaled(0.5, length);
  const back = scaled(-1, halfLength);
  const front = scaled(0.5, halfLength);
  const hinge = scaled(-0.4, length);
  return {
    type: "model",
    location,
    id: id ?? "deskTools",
    name: "stapler",
    draw: {
      family: "deskTools",
      units: DESK_TOOLS_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: "stapler",
          options: {
            stapler: {
              limits: authoredLimits(DESK_TOOLS_UNITS, {
                length: "The stapler has a positive length.",
                width: "The stapler has a positive width.",
                baseHeight: "The base has a positive height.",
                armHeight: "The arm has a positive height.",
                throatHeight: "Paper enters a positive mouth.",
                mass: "The stapler has a positive mass.",
              }),
            },
            rubberStamp: {},
            inkPad: {},
            fileFolder: {},
          },
        },
      },
    },
    parts: [
      {
        id: "base",
        shape: { type: "box", width, height: base, depth: length },
        color: "#24272c",
        surface: "steel",
      },
      {
        id: "pedestal",
        shape: {
          type: "box",
          width,
          height: throat,
          depth: scaled(0.1, length),
        },
        color: "#24272c",
        surface: "steel",
      },
      {
        id: "arm",
        shape: { type: "box", width, height: arm, depth: length },
        color: "#2b5c8a",
        surface: "steel",
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "base", align: { y: "min" } } },
      {
        parent: { part: null, offset: { y: base, z: back } },
        child: { part: "pedestal", align: { y: "min", z: "min" } },
      },
      {
        parent: { part: null, offset: { y: open } },
        child: { part: "arm", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "pressTop",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: open, z: hinge },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: {
          point: { part: "arm", align: { y: "min", z: "max" } },
          plane: {
            part: null,
            offset: { y: base },
            facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
          },
        },
        carries: ["arm"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "throat",
        kind: "aperture",
        at: {
          part: null,
          offset: { y: sum(base, scaled(0.5, throat)), z: front },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        height: throat,
        rides: null,
      },
      {
        id: "base",
        kind: "surface",
        at: {
          part: null,
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth: difference(length, scaled(0.1, length)),
        rides: null,
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "steel",
      rests: "steel",
    },
  };
}
