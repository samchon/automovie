import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBellFrame } from "../../architecture/structure/AutoMovieArchetypeBellFrame";

/**
 * Four posts on a plinth that runs forward as a step, side beams and a
 * crossbeam between their tops, a gable roof with its ridge front to back, and
 * a flared bell with its clapper under the crossbeam.
 */
export function declareBellFrame(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeBellFrame.Dimension,
    object
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<"step", AutoMovieArchetypeBellFrame.Dimension> {
  const { width, depth, height, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeBellFrame.Dimension, number>
  >;
  const wood: string = "#674d3a";
  const bronze: string = "#7c6546";
  const lip: string = "#4f4636";
  const post: number = 0.09 * width;
  const plinth: number = 0.22;
  const step: number = 0.38;
  const eave: number = height - 0.26 * width;
  const overhang: number = width / 2 + post;
  const bell: number = 0.32 * Math.min(width - 2 * post, depth);
  const waist: number = 0.62 * bell;
  const flare: number = 0.65 * bell;

  const sides = [
    { side: -1, x: "min" },
    { side: 1, x: "max" },
  ] as const;
  const ends = [
    { end: -1, z: "min", back: 0 },
    { end: 1, z: "max", back: -step },
  ] as const;
  return {
    id,
    name: "bell frame",
    dimensions,
    parts: [
      {
        id: "plinth",
        color: "#8a8170",
        shape: { type: "box", width, height: plinth, depth: depth + step },
      },
      ...sides.flatMap(({ side }): IAutoMovieModelElement[] => [
        ...ends.map(
          ({ end }): IAutoMovieModelElement => ({
            id: `post-${side}-${end}`,
            color: wood,
            shape: {
              type: "box",
              width: post,
              height: eave - plinth,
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
            depth: depth - 2 * post,
          },
        },
      ]),
      {
        id: "crossbeam",
        color: wood,
        shape: {
          type: "box",
          width: width - 2 * post,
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
            { x: -overhang, y: 0 },
            { x: overhang, y: 0 },
            { x: 0, y: height - eave },
          ],
          depth: depth + 2 * post,
        },
      },
      {
        id: "bell-shoulder",
        color: bronze,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: waist },
            { y: 1.6 * bell - flare, outer: 0.37 * bell },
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
        shape: { type: "cylinder", radius: 1.03 * bell, height: 0.09 * bell },
      },
      {
        id: "clapper",
        color: lip,
        shape: { type: "sphere", radius: 0.12 * bell },
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { z: -depth / 2 } },
        child: { part: "plinth", align: { y: "min", z: "min" } },
      },
      ...sides.flatMap(({ side, x }): IAutoMovieModelConnection[] => [
        ...ends.map(
          ({ end, z, back }): IAutoMovieModelConnection => ({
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
      ]),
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
          offset: { y: -0.13 * bell },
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
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
