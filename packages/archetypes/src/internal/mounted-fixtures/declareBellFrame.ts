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

type Dimension = AutoMovieArchetypeBellFrame.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

const dim = quantity<Dimension>;

/**
 * Four posts on a plinth that runs forward as a step, side beams and a
 * crossbeam between their tops, a gable roof with its ridge front to back, and
 * a flared bell with its clapper under the crossbeam.
 *
 * Every size written here as a number or a share is authored.
 */
export function declareBellFrame(
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<"step", Dimension> {
  const width: Quantity = dim("width");
  const depth: Quantity = dim("depth");
  const height: Quantity = dim("height");
  const wood: string = "#674d3a";
  const bronze: string = "#7c6546";
  const lip: string = "#4f4636";
  const post: Quantity = scaled(0.09, width);
  const plinth: number = 0.22;
  const step: number = 0.38;
  const eave: Quantity = difference(height, scaled(0.26, width));
  const overhang: Quantity = sum(scaled(0.5, width), post);
  const inner: Quantity = difference(width, scaled(2, post));
  const bell: Quantity = {
    operator: "min",
    left: scaled(0.32, inner),
    right: scaled(0.32, depth),
  };
  const times = (factor: number): Quantity => scaled(factor, bell);
  const waist: Quantity = times(0.62);
  const flare: Quantity = times(0.65);

  const sides = [
    { side: -1, x: "min" },
    { side: 1, x: "max" },
  ] as const;
  const ends = [
    { end: -1, z: "min", back: 0 },
    { end: 1, z: "max", back: -step },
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
      {
        id: "bell-shoulder",
        color: bronze,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: waist },
            { y: difference(times(1.6), flare), outer: times(0.37) },
          ],
          segments: 12,
        },
      },
      {
        id: "bell-flare",
        color: bronze,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: bell },
            { y: flare, outer: waist },
          ],
          segments: 12,
        },
      },
      {
        id: "bell-lip",
        color: lip,
        shape: { type: "cylinder", radius: times(1.03), height: times(0.09) },
      },
      {
        id: "clapper",
        color: lip,
        shape: { type: "sphere", radius: times(0.12) },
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
      {
        parent: { part: "crossbeam", align: { y: "min" } },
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
          part: "bell-flare",
          align: { y: "min" },
          offset: { y: times(-0.13) },
        },
        child: { part: "clapper" },
      },
    ],
    sites: [
      {
        id: "step",
        kind: "surface",
        at: {
          part: "plinth",
          align: { y: "max", z: "max" },
          offset: { z: -step / 2 },
        },
        width,
        depth: step,
      },
    ],
    physics: { mass: dim("mass"), material: "composite", acoustic: "metal" },
  };
}
