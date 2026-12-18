import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeGuitar } from "../../models/music/AutoMovieArchetypeGuitar";
import { STRINGED_CONSTRUCTION_EBONY } from "./STRINGED_CONSTRUCTION_EBONY";
import { STRINGED_CONSTRUCTION_ESTIMATES } from "./STRINGED_CONSTRUCTION_ESTIMATES";
import { STRINGED_CONSTRUCTION_FRETS } from "./STRINGED_CONSTRUCTION_FRETS";
import { STRINGED_CONSTRUCTION_WOOD } from "./STRINGED_CONSTRUCTION_WOOD";
import { declareStrings } from "./declareStrings";

/**
 * A steel-string guitar lying on its back: the body from its tail at `-X` to
 * the neck joint at the origin, the neck from there to the nut at the
 * fourteenth fret's distance, and the headstock beyond.
 *
 * The frets and strings lie in the soundboard's plane. `fret<n>` is where a
 * fingertip stops the strings behind the `n`th fret, midway to fret `n - 1`:
 * the frets are the equal-tempered stops of the scale length from the nut.
 */
export function declareGuitar(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeGuitar.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGuitar.Affordance,
  AutoMovieArchetypeGuitar.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeGuitar.Dimension, number>
  >;
  const {
    nut,
    saddle,
    bodyLength,
    bodyWidth,
    bodyDepth,
    mass,
    guitarNeckReach,
    guitarFingerboardLength,
    guitarFingerboardMidWidth,
    guitarFretSpan,
  } = values;
  const { neck, head } = STRINGED_CONSTRUCTION_ESTIMATES;
  const end = { part: "neck", align: { x: "max", y: "max" } } as const;
  // A share of one dimension.
  const part = (
    dimension: AutoMovieArchetypeGuitar.Dimension,
    factor: number,
  ): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { [dimension]: 1 } }] },
      values,
    );
  // The strings' outer edges where the fret's own frame crosses them.
  const cross = (side: 1 | -1): IAutoMovieModelAnchor => ({
    part: null,
    cast: {
      from: { ...end, offset: { z: part("nut", side / 2) } },
      toward: {
        to: {
          ...end,
          offset: { x: part("scale", -1), z: part("saddle", side / 2) },
        },
      },
      stop: { plane: { part: null, turn: { z: -90 } } },
    },
  });
  return {
    id,
    name: "guitar",
    dimensions,
    parts: [
      {
        id: "body",
        shape: {
          type: "box",
          width: bodyLength,
          height: bodyDepth,
          depth: bodyWidth,
        },
        color: STRINGED_CONSTRUCTION_WOOD,
      },
      {
        id: "neck",
        shape: {
          type: "box",
          width: guitarNeckReach,
          height: neck,
          depth: guitarFingerboardMidWidth,
        },
        color: STRINGED_CONSTRUCTION_EBONY,
      },
      {
        id: "headstock",
        shape: {
          type: "box",
          width: head,
          height: neck / 2,
          depth: part("nut", 1.6),
        },
        color: STRINGED_CONSTRUCTION_WOOD,
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "body", align: { x: "max", y: "min" } },
      },
      {
        parent: { part: "body", align: { x: "max", y: "max" } },
        child: { part: "neck", align: { x: "min", y: "max" } },
      },
      {
        parent: end,
        child: { part: "headstock", align: { x: "min", y: "max" } },
      },
    ],
    sites: [
      {
        id: "lap",
        kind: "surface",
        materialPart: "body",
        at: {
          part: "body",
          align: { z: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: "x" },
        },
        width: bodyLength,
        depth: bodyDepth,
      },
      {
        id: "strapTail",
        kind: "hook",
        materialPart: "body",
        at: {
          part: "body",
          align: { x: "min" },
          facing: { out: { x: -1, y: 0, z: 0 }, along: "z" },
        },
      },
      {
        id: "strapHeel",
        kind: "hook",
        materialPart: "body",
        at: {
          part: "body",
          align: { x: "max" },
          facing: { out: { x: 1, y: 0, z: 0 }, along: "z" },
        },
      },
      ...declareStrings(
        6,
        { at: end, span: nut },
        { at: { ...end, offset: { x: part("scale", -1) } }, span: saddle },
      ),
      {
        id: "neck",
        kind: "bar",
        symmetry: "half",
        at: { part: "neck", align: { y: "max" } },
        grip: "power",
        length: guitarNeckReach,
      },
      {
        id: "body",
        kind: "surface",
        at: {
          part: "body",
          align: { x: "max", y: "max" },
          offset: { x: part("guitarFingerboardLength", -1 / 2) },
        },
        width: guitarFingerboardLength,
        depth: saddle,
      },
    ],
    repeats: [
      {
        sites: [
          {
            id: "fret",
            kind: "bar",
            symmetry: "half",
            at: {
              part: null,
              facing: {
                out: { x: 0, y: 1, z: 0 },
                along: { x: 0, y: 0, z: -1 },
              },
            },
            length: { between: [cross(1), cross(-1)] },
          },
        ],
        at: {
          ...end,
          offset: { x: part("guitarFretStart", -1) },
          turn: { y: 180 },
        },
        course: {
          type: "line",
          along: "x",
          align: "min",
          length: guitarFretSpan,
          space: { octave: 12 },
        },
        count: STRINGED_CONSTRUCTION_FRETS,
        first: 1,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
