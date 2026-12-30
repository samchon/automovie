import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBellFrame } from "../../models/architecture/structure/AutoMovieArchetypeBellFrame";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";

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
  location: IAutoMovieCompilerLocation | undefined,
  id: string | undefined,
  form: Readonly<AutoMovieArchetypeBellFrame.IBellForm>,
  draw: IAutoMovieModelDraw<Dimension>,
  colors: Readonly<
    Record<"plinth" | "timber" | "canopy" | "bell" | "lip" | "iron", string>
  >,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeBellFrame.Affordance,
  Dimension
> {
  const width: Quantity = dim("width");
  const depth: Quantity = dim("depth");
  const height: Quantity = dim("height");
  const { timber: wood, bell: bronze, lip, iron: dark } = colors;
  const post: Quantity = dim("postWidth");
  const plinth: Quantity = dim("plinthHeight");
  const step: Quantity = dim("stepDepth");
  const eave: Quantity = difference(height, dim("roofRise"));
  const eaves: Quantity = dim("eaves");
  const overhang: Quantity = sum(scaled(0.5, width), eaves);
  const inner: Quantity = difference(width, scaled(2, post));
  /** A share of the bell's mouth radius. */
  const times = (factor: Quantity): Quantity =>
    scaled(factor, scaled(0.5, dim("bellDiameter")));
  const wall: Quantity = dim("bellWall");
  const inside = (outer: Quantity): Quantity => difference(outer, wall);
  const waist: Quantity = times(form.waist);
  const crown: Quantity = times(form.crown);
  const iron: Quantity = times(form.iron);
  const bellHeight: Quantity = dim("bellHeight");
  const flare: Quantity = scaled(form.flareHeight, bellHeight);
  const lipHeight: Quantity = scaled(form.lipHeight, bellHeight);
  const shoulder: Quantity = difference(
    difference(difference(bellHeight, flare), lipHeight),
    wall,
  );
  /** A place under the crossbeam's middle. */
  const under = (x: Quantity, down: Quantity) => ({
    part: "crossbeam",
    align: { y: "min" as const },
    offset: { x, y: times(scaled(-1, down)) },
  });
  const axle = under(0, form.drop);
  const crownTop = under(0, sum<Dimension>(form.drop, form.yoke));
  // The axle ends at the far side of each hanger.
  const reach = sum<Dimension>(form.hanger, form.iron);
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
    relations: [
      {
        type: "apart",
        things: ["clapper-rod", "clapper"],
        from: ["bell-shoulder", "bell-flare", "bell-lip"],
      },
      {
        type: "apart",
        things: ["bell-crown", "bell-shoulder", "bell-flare", "bell-lip"],
        from: [
          "axle",
          "hanger--1",
          "hanger-1",
          "crossbeam",
          "post--1--1",
          "post--1-1",
          "post-1--1",
          "post-1-1",
          "side-beam--1",
          "side-beam-1",
          "canopy",
        ],
      },
      {
        type: "above",
        things: [
          "bell-crown",
          "bell-shoulder",
          "bell-flare",
          "bell-lip",
          "clapper-rod",
          "clapper",
        ],
        distance: plinth,
      },
    ],
    parts: [
      {
        id: "plinth",
        color: colors.plinth,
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
        color: colors.canopy,
        shape: {
          type: "extrusion",
          outer: [
            { x: scaled(-1, overhang), y: 0 },
            { x: overhang, y: 0 },
            { x: 0, y: difference(height, eave) },
          ],
          depth: sum(depth, scaled(2, eaves)),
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
            from: under(times(scaled<Dimension>(side, form.hanger)), 0),
            to: under(times(scaled<Dimension>(side, form.hanger)), form.drop),
          },
        }),
      ),
      {
        id: "axle",
        color: dark,
        shape: {
          type: "strut",
          radius: iron,
          from: under(times(scaled(-1, reach)), form.drop),
          to: under(times(reach), form.drop),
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
              outer: times(form.lip),
              inner: inside(times(1)),
            },
            {
              y: lipHeight,
              outer: times(form.lip),
              inner: inside(times(1)),
            },
          ],
        },
      },
      {
        id: "clapper-rod",
        color: dark,
        shape: {
          type: "strut",
          radius: times(form.rod),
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
        shape: { type: "sphere", radius: times(form.ball) },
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
    fits: [
      // Hangers and yoke meet the axle on its axis.
      { parts: ["hanger--1", "hanger-1", "axle", "yoke"], depth: iron },
      // The clapper rod ends at the clapper ball's centre.
      {
        parts: ["clapper-rod", "clapper"],
        depth: larger(times(form.ball), times(form.rod)),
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
    sites: touching([
      {
        id: "step",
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
    ]),
    physics: { mass: dim("mass"), material: "composite", acoustic: "metal" },
  };
}
