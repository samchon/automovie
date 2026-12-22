import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeDeskTools } from "../../models/props/household/AutoMovieArchetypeDeskTools";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { DESK_TOOLS_UNITS } from "./DESK_TOOLS_UNITS";

type Dimension = AutoMovieArchetypeDeskTools.Dimension;
type Affordance = AutoMovieArchetypeDeskTools.Affordance;

const BLACK: string = "#24272c";
const STEEL: string = "#b9bdc3";

/**
 * A stapler on its base, its mouth toward `+Z`: a cap over a staple magazine
 * that turns down about the post at the back until it meets the anvil.
 */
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
  const halfWidth = scaled(0.5, width);
  const back = scaled(-1, halfLength);
  const post = scaled(0.08, length);
  const anvil = scaled(0.08, throat);
  const nose = difference<Dimension>(halfWidth, halfLength);
  // A strip as long and wide as the stapler with a round front, seen from above.
  const strip = (
    name: string,
    height: IAutoMovieModelDeclaration.IBind<number, Dimension>,
    color: string,
  ): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> => ({
    id: name,
    shape: {
      type: "extrusion",
      outer: [
        {
          center: { x: 0, y: nose },
          radii: { x: halfWidth, y: halfWidth },
          from: 180,
          to: 360,
          segments: 16,
        },
        { x: halfWidth, y: halfLength },
        { x: scaled(-1, halfWidth), y: halfLength },
      ],
      depth: height,
    },
    color,
    surface: "steel",
  });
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
      constraints: [
        {
          terms: { length: 1, width: -2 },
          minimum: 0,
          reason: "The arm is longer than its round front.",
        },
      ],
    },
    parts: [
      strip("base", base, BLACK),
      {
        id: "pedestal",
        shape: {
          type: "box",
          width: scaled(0.8, width),
          height: throat,
          depth: post,
        },
        color: BLACK,
        surface: "steel",
      },
      {
        id: "anvil",
        shape: {
          type: "box",
          width: scaled(0.42, width),
          height: anvil,
          depth: scaled(0.1, length),
        },
        color: STEEL,
        surface: "steel",
      },
      {
        id: "magazine",
        shape: {
          type: "box",
          width: scaled(0.42, width),
          height: scaled(0.5, arm),
          depth: scaled(0.98, length),
        },
        color: STEEL,
        surface: "steel",
      },
      strip("cap", scaled(0.6, arm), "#2b5c8a"),
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: scaled(0.5, base) },
          turn: { x: -90 },
        },
        child: { part: "base" },
      },
      {
        parent: { part: null, offset: { y: base, z: back } },
        child: { part: "pedestal", align: { y: "min", z: "min" } },
      },
      {
        parent: {
          part: null,
          offset: { y: base, z: scaled(0.49, length) },
        },
        child: { part: "anvil", align: { y: "min", z: "max" } },
      },
      {
        parent: { part: null, offset: { y: open } },
        child: { part: "magazine", align: { y: "min" } },
      },
      {
        parent: {
          part: null,
          offset: { y: sum(open, scaled(0.7, arm)) },
          turn: { x: -90 },
        },
        child: { part: "cap" },
      },
    ],
    joints: [
      {
        id: "pressTop",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: open, z: sum(back, post) },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: {
          point: { part: "magazine", align: { y: "min", z: "max" } },
          plane: { part: null, offset: { y: sum(base, anvil) } },
        },
        carries: ["magazine", "cap"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "pressPad",
        kind: "surface",
        at: {
          part: null,
          offset: { y: sum(open, arm), z: scaled(0.25, length) },
        },
        width,
        depth: scaled(0.3, length),
        rides: "pressTop",
      },
      {
        id: "throat",
        kind: "aperture",
        at: {
          part: null,
          offset: { y: base, z: halfLength },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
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
        depth: length,
        rides: null,
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "steel",
      rests: "rubber",
    },
  };
}
