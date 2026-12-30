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
import { touching } from "../contact-surfaces/touching";
import { DESK_TOOLS_BUILDS } from "./DESK_TOOLS_BUILDS";
import { DESK_TOOLS_COLORS } from "./DESK_TOOLS_COLORS";
import { DESK_TOOLS_UNITS } from "./DESK_TOOLS_UNITS";

/**
 * A stapler on its base, its mouth toward `+Z`: a cap over a staple magazine
 * that turns down about the post at the back until it meets the anvil. The cap
 * lifts off the open magazine, in which a strip of staples lies.
 */
export function createStapler(
  params: AutoMovieArchetypeDeskTools.IStaplerParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, build: made, colors: chosen, ...fixed } = params;
  const build = { ...DESK_TOOLS_BUILDS.stapler, ...made };
  const colors = { ...DESK_TOOLS_COLORS.stapler, ...chosen };
  const length = quantity<Dimension>("length");
  const width = quantity<Dimension>("width");
  const base = quantity<Dimension>("baseHeight");
  const arm = quantity<Dimension>("armHeight");
  const throat = quantity<Dimension>("throatHeight");
  const open = sum<Dimension>(base, throat);
  const halfLength = scaled(0.5, length);
  const halfWidth = scaled(0.5, width);
  const back = scaled(-1, halfLength);
  const post = scaled(build.post, length);
  const anvil = scaled(build.anvil, throat);
  const nose = difference<Dimension>(halfWidth, halfLength);
  const { magazine } = build;
  const wall = scaled(magazine.wall, width);
  const side = scaled(scaled<never>(0.5, magazine.width), width);
  const inner = difference<Dimension>(side, wall);
  const deep = scaled(magazine.height, arm);
  const seat = sum<Dimension>(open, deep);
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
          terms: { length: 1, width: -0.5 },
          minimum: 0,
          reason: "The arm is longer than its round front.",
        },
      ],
    },
    parts: [
      strip("base", base, colors.body),
      {
        id: "pedestal",
        shape: {
          type: "box",
          width: scaled(build.pedestal, width),
          height: throat,
          depth: post,
        },
        color: colors.body,
        surface: "steel",
      },
      {
        id: "anvil",
        shape: {
          type: "box",
          width: scaled(magazine.width, width),
          height: anvil,
          depth: scaled(build.anvilDepth, length),
        },
        color: colors.steel,
        surface: "steel",
      },
      {
        id: "magazine",
        // A channel, open to the cap over it.
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-1, side), y: 0 },
            { x: side, y: 0 },
            { x: side, y: deep },
            { x: inner, y: deep },
            { x: inner, y: wall },
            { x: scaled(-1, inner), y: wall },
            { x: scaled(-1, inner), y: deep },
            { x: scaled(-1, side), y: deep },
          ],
          depth: scaled(magazine.length, length),
        },
        color: colors.steel,
        surface: "steel",
      },
      {
        // The strip stays whole. A staple that is driven is a thing of its own.
        id: "staples",
        shape: {
          type: "box",
          width: scaled(scaled<never>(2, build.strip.width), inner),
          height: scaled(build.strip.height, difference<Dimension>(deep, wall)),
          depth: scaled(build.staples, length),
        },
        color: colors.steel,
        surface: "steel",
      },
      strip("cap", scaled(difference<never>(1, magazine.height), arm), colors.cap),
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
          offset: { y: base, z: scaled(scaled<never>(0.5, magazine.length), length) },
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
          offset: { y: sum(open, wall), z: scaled(scaled<never>(0.5, magazine.length), length) },
        },
        child: { part: "staples", align: { y: "min", z: "max" } },
      },
      {
        parent: {
          part: null,
          offset: { y: sum(open, scaled(scaled<never>(0.5, sum<never>(1, magazine.height)), arm)) },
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
        carries: ["magazine", "staples"],
        rides: null,
      },
      {
        id: "capLift",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: seat, z: back },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: build.opening,
        carries: ["cap"],
        rides: "pressTop",
      },
    ],
    sites: touching([
      {
        id: "push",
        at: {
          part: null,
          // The middle of the cap's front half.
          offset: { y: sum(open, arm), z: scaled(0.25, length) },
        },
        width,
        // The front half of the cap, away from the post.
        depth: halfLength,
        rides: "capLift",
      },
      {
        id: "magazine",
        at: { part: null, offset: { y: sum(open, wall) } },
        width: scaled(2, inner),
        depth: scaled(magazine.length, length),
        height: difference<Dimension>(deep, wall),
        rides: "pressTop",
      },
      {
        id: "mouth",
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
        id: "rest",
        at: {
          part: null,
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width,
        depth: length,
        rides: null,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "steel",
      rests: "rubber",
    },
  };
}
type Dimension = AutoMovieArchetypeDeskTools.Dimension;

type Affordance = AutoMovieArchetypeDeskTools.Affordance;
