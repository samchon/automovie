import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeBellFrame } from "../../models/architecture/structure/AutoMovieArchetypeBellFrame";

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
  const law = (
    terms: Parameters<typeof AutoMovieCoreModelCompiler.derive>[0]["terms"],
    values: Parameters<typeof AutoMovieCoreModelCompiler.derive>[1],
    most?: number,
  ): number => AutoMovieCoreModelCompiler.derive({ terms, most }, values);
  const post: number = law([{ factor: 0.09, powers: { width: 1 } }], { width });
  const plinth: number = 0.22;
  const step: number = 0.38;
  const eave: number = law(
    [
      { factor: 1, powers: { height: 1 } },
      { factor: -0.26, powers: { width: 1 } },
    ],
    { height, width },
  );
  const overhang: number = law(
    [
      { factor: 0.5, powers: { width: 1 } },
      { factor: 1, powers: { post: 1 } },
    ],
    { width, post },
  );
  const inner: number = law(
    [
      { factor: 1, powers: { width: 1 } },
      { factor: -2, powers: { post: 1 } },
    ],
    { width, post },
  );
  const bell: number = law(
    [{ factor: 0.32, powers: { inner: 1 } }],
    { inner },
    law([{ factor: 0.32, powers: { depth: 1 } }], { depth }),
  );
  const times = (factor: number): number =>
    law([{ factor, powers: { bell: 1 } }], { bell });
  const waist: number = times(0.62);
  const flare: number = times(0.65);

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
        shape: {
          type: "box",
          width,
          height: plinth,
          depth: law(
            [{ factor: 1, powers: { depth: 1 } }, { factor: step }],
            { depth },
          ),
        },
      },
      ...sides.flatMap(({ side }): IAutoMovieModelElement[] => [
        ...ends.map(
          ({ end }): IAutoMovieModelElement => ({
            id: `post-${side}-${end}`,
            color: wood,
            shape: {
              type: "box",
              width: post,
              height: law(
                [{ factor: 1, powers: { eave: 1 } }, { factor: -plinth }],
                { eave },
              ),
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
            depth: law(
              [
                { factor: 1, powers: { depth: 1 } },
                { factor: -2, powers: { post: 1 } },
              ],
              { depth, post },
            ),
          },
        },
      ]),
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
            {
              x: law([{ factor: -1, powers: { overhang: 1 } }], { overhang }),
              y: 0,
            },
            { x: overhang, y: 0 },
            {
              x: 0,
              y: law(
                [
                  { factor: 1, powers: { height: 1 } },
                  { factor: -1, powers: { eave: 1 } },
                ],
                { height, eave },
              ),
            },
          ],
          depth: law(
            [
              { factor: 1, powers: { depth: 1 } },
              { factor: 2, powers: { post: 1 } },
            ],
            { depth, post },
          ),
        },
      },
      {
        id: "bell-shoulder",
        color: bronze,
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: waist },
            {
              y: law(
                [
                  { factor: 1.6, powers: { bell: 1 } },
                  { factor: -1, powers: { flare: 1 } },
                ],
                { bell, flare },
              ),
              outer: times(0.37),
            },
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
          offset: {
            z: law([{ factor: -0.5, powers: { depth: 1 } }], { depth }),
          },
        },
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
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
