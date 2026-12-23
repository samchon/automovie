import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBellFrame } from "../../models/architecture/structure/AutoMovieArchetypeBellFrame";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { BELL_PROFILE } from "./BELL_PROFILE";

type Dimension = AutoMovieArchetypeBellFrame.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

const dim = quantity<Dimension>;

/**
 * Four posts on a plinth that runs forward as a step, side beams and a
 * crossbeam between their tops, a gable roof with its ridge front to back, and
 * a hollow flared bell that swings front to back on an axle hung under the
 * crossbeam, with a clapper that swings in it.
 */
export function declareBellFrame(
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBellFrame.Affordance,
  Dimension
> {
  const width: Quantity = dim("width");
  const depth: Quantity = dim("depth");
  const height: Quantity = dim("height");
  const wood: string = "#674d3a";
  const bronze: string = "#7c6546";
  const lip: string = "#4f4636";
  const dark: string = "#3a3733";
  const post: Quantity = dim("postWidth");
  const plinth: Quantity = dim("plinthHeight");
  const step: Quantity = dim("stepDepth");
  const eave: Quantity = difference(height, dim("roofRise"));
  const overhang: Quantity = sum(scaled(0.5, width), post);
  const inner: Quantity = difference(width, scaled(2, post));
  /** A share of the bell's mouth radius. */
  const times = (factor: number): Quantity =>
    scaled(0.5 * factor, dim("bellDiameter"));
  const wall: Quantity = dim("bellWall");
  const inside = (outer: Quantity): Quantity => difference(outer, wall);
  const waist: Quantity = times(BELL_PROFILE.waist);
  const crown: Quantity = times(BELL_PROFILE.crown);
  const iron: Quantity = times(BELL_PROFILE.iron);
  const bellHeight: Quantity = dim("bellHeight");
  const flare: Quantity = scaled(BELL_PROFILE.flareHeight, bellHeight);
  const lipHeight: Quantity = scaled(BELL_PROFILE.lipHeight, bellHeight);
  const shoulder: Quantity = difference(
    difference(difference(bellHeight, flare), lipHeight),
    wall,
  );
  /** A place under the crossbeam's middle. */
  const under = (x: Quantity, down: number) => ({
    part: "crossbeam",
    align: { y: "min" as const },
    offset: { x, y: times(-down) },
  });
  const axle = under(0, BELL_PROFILE.drop);
  const crownTop = under(0, BELL_PROFILE.drop + BELL_PROFILE.yoke);
  const forward = {
    out: { x: 1, y: 0, z: 0 },
    along: { x: 0, y: 0, z: 1 },
  } as const;

  const sides = [
    { side: -1, x: "min" },
    { side: 1, x: "max" },
  ] as const;
  const ends = [
    { end: -1, z: "min", back: 0 },
    { end: 1, z: "max", back: scaled(-1, step) },
  ] as const;
  return {
    type: "model",
    location,
    id: id ?? "bellFrame",
    name: "bell frame",
    draw,
    parts: [
      {
        id: "plinth",
        color: "#8a8170",
        shape: {
          type: "box",
          width,
          height: plinth,
          depth: sum(depth, step),
        },
      },
      ...sides.flatMap(
        ({
          side,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        >[] => [
          ...ends.map(
            ({
              end,
            }): IAutoMovieModelDeclaration.INode<
              IAutoMovieModelElement,
              Dimension
            > => ({
              id: `post-${side}-${end}`,
              color: wood,
              shape: {
                type: "box",
                width: post,
                height: difference(eave, plinth),
                depth: post,
              },
            }),
          ),
          {
            id: `side-beam-${side}`,
            color: wood,
            shape: {
              type: "box",
              width: post,
              height: post,
              depth: difference(depth, scaled(2, post)),
            },
          },
        ],
      ),
      {
        id: "crossbeam",
        color: wood,
        shape: {
          type: "box",
          width: inner,
          height: post,
          depth: post,
        },
      },
      {
        id: "canopy",
        color: "#4a4338",
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-1, overhang), y: 0 },
            { x: overhang, y: 0 },
            { x: 0, y: difference(height, eave) },
          ],
          depth: sum(depth, scaled(2, post)),
        },
      },
      ...([-1, 1] as const).map(
        (side): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: `hanger-${side}`,
          color: dark,
          shape: {
            type: "strut",
            radius: iron,
            from: under(times(0.3 * side), 0),
            to: under(times(0.3 * side), BELL_PROFILE.drop),
          },
        }),
      ),
      {
        id: "axle",
        color: dark,
        shape: {
          type: "strut",
          radius: iron,
          from: under(times(-0.36), BELL_PROFILE.drop),
          to: under(times(0.36), BELL_PROFILE.drop),
        },
      },
      {
        id: "yoke",
        color: dark,
        shape: { type: "strut", radius: iron, from: axle, to: crownTop },
      },
      {
        id: "bell-crown",
        color: bronze,
        shape: { type: "cylinder", radius: crown, height: wall },
      },
      {
        id: "bell-shoulder",
        color: bronze,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: waist, inner: inside(waist) },
            { y: shoulder, outer: crown, inner: inside(crown) },
          ],
          segments: 24,
        },
      },
      {
        id: "bell-flare",
        color: bronze,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: times(1), inner: inside(times(1)) },
            { y: flare, outer: waist, inner: inside(waist) },
          ],
          segments: 24,
        },
      },
      {
        id: "bell-lip",
        color: lip,
        shape: {
          type: "tube",
          stations: [
            {
              y: 0,
              outer: times(BELL_PROFILE.lip),
              inner: inside(times(1)),
            },
            {
              y: lipHeight,
              outer: times(BELL_PROFILE.lip),
              inner: inside(times(1)),
            },
          ],
          segments: 24,
        },
      },
      {
        id: "clapper-rod",
        color: dark,
        shape: {
          type: "strut",
          radius: scaled(0.6, iron),
          from: { part: "bell-crown", align: { y: "min" } },
          to: {
            part: "bell-crown",
            align: { y: "min" },
            offset: { y: scaled(-1, dim("clapperLength")) },
          },
        },
      },
      {
        id: "clapper",
        color: lip,
        shape: { type: "sphere", radius: times(BELL_PROFILE.ball) },
      },
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { z: scaled(-0.5, depth) },
        },
        child: { part: "plinth", align: { y: "min", z: "min" } },
      },
      ...sides.flatMap(
        ({
          side,
          x,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelConnection,
          Dimension
        >[] => [
          ...ends.map(
            ({
              end,
              z,
              back,
            }): IAutoMovieModelDeclaration.INode<
              IAutoMovieModelConnection,
              Dimension
            > => ({
              parent: {
                part: "plinth",
                align: { x, y: "max", z },
                offset: { z: back },
              },
              child: { part: `post-${side}-${end}`, align: { x, y: "min", z } },
            }),
          ),
          {
            parent: { part: `post-${side}--1`, align: { y: "max", z: "max" } },
            child: { part: `side-beam-${side}`, align: { y: "max", z: "min" } },
          },
        ],
      ),
      {
        parent: { part: "side-beam--1", align: { x: "max", y: "max" } },
        child: { part: "crossbeam", align: { x: "min", y: "max" } },
      },
      {
        parent: { part: "crossbeam", align: { y: "max" } },
        child: { part: "canopy" },
      },
      { parent: crownTop, child: { part: "bell-crown", align: { y: "max" } } },
      {
        parent: { part: "bell-crown", align: { y: "min" } },
        child: { part: "bell-shoulder", align: { y: "max" } },
      },
      {
        parent: { part: "bell-shoulder", align: { y: "min" } },
        child: { part: "bell-flare", align: { y: "max" } },
      },
      {
        parent: { part: "bell-flare", align: { y: "min" } },
        child: { part: "bell-lip", align: { y: "max" } },
      },
      {
        parent: {
          part: "bell-crown",
          align: { y: "min" },
          offset: { y: scaled(-1, dim("clapperLength")) },
        },
        child: { part: "clapper" },
      },
    ],
    joints: [
      {
        id: "bell",
        kind: "hinge",
        at: { ...axle, axes: "model", facing: forward },
        travel: dim("bellTravel"),
        reverse: dim("bellTravel"),
        carries: ["yoke", "bell-crown", "bell-shoulder", "bell-flare", "bell-lip"],
        rides: null,
      },
      {
        id: "clapper",
        kind: "hinge",
        at: {
          part: "bell-crown",
          align: { y: "min" },
          axes: "model",
          facing: forward,
        },
        travel: dim("clapperTravel"),
        reverse: dim("clapperTravel"),
        carries: ["clapper-rod", "clapper"],
        rides: "bell",
      },
    ],
    sites: [
      {
        id: "step",
        kind: "surface",
        at: {
          part: "plinth",
          align: { y: "max", z: "max" },
          offset: { z: scaled(-0.5, step) },
        },
        width,
        depth: step,
      },
      {
        id: "lip",
        kind: "surface",
        direction: "normal",
        at: {
          part: "bell-lip",
          align: { y: "center", z: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: lipHeight,
        depth: lipHeight,
        rides: "bell",
      },
    ],
    physics: { mass: dim("mass"), material: "composite", acoustic: "metal" },
  };
}
