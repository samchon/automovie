import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeGuitar } from "../../music/AutoMovieArchetypeGuitar";
import { STRINGED_CONSTRUCTION_EBONY } from "./STRINGED_CONSTRUCTION_EBONY";
import { STRINGED_CONSTRUCTION_ESTIMATES } from "./STRINGED_CONSTRUCTION_ESTIMATES";
import { STRINGED_CONSTRUCTION_FRETS } from "./STRINGED_CONSTRUCTION_FRETS";
import { STRINGED_CONSTRUCTION_JOINT } from "./STRINGED_CONSTRUCTION_JOINT";
import { STRINGED_CONSTRUCTION_SEMITONE } from "./STRINGED_CONSTRUCTION_SEMITONE";
import { STRINGED_CONSTRUCTION_WOOD } from "./STRINGED_CONSTRUCTION_WOOD";
import { declareStrings } from "./declareStrings";

/**
 * A steel-string guitar lying on its back: the body from its tail at `-X` to
 * the neck joint at the origin, the neck from there to the nut at the
 * fourteenth fret's distance, and the headstock beyond.
 *
 * The frets and strings lie in the soundboard's plane. `fret<n>` is where a
 * fingertip stops the strings behind the `n`th fret, midway to fret `n - 1`.
 */
export function declareGuitar(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeGuitar.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeGuitar.Affordance,
  AutoMovieArchetypeGuitar.Dimension
> {
  const { scale, nut, saddle, bodyLength, bodyWidth, bodyDepth, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeGuitar.Dimension, number>
    >;
  const { neck, head } = STRINGED_CONSTRUCTION_ESTIMATES;
  /** A fret's distance from the nut, fret 0 being the nut. */
  const fretAt = (fret: number): number =>
    scale - scale / STRINGED_CONSTRUCTION_SEMITONE ** fret;
  /** The fingerboard's width at a distance from the nut. */
  const boardAt = (distance: number): number =>
    nut + ((saddle - nut) * distance) / scale;
  const reach: number = fretAt(STRINGED_CONSTRUCTION_JOINT);
  const board: number = scale - reach;
  const end = { part: "neck", align: { x: "max", y: "max" } } as const;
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
          width: reach,
          height: neck,
          depth: boardAt(reach / 2),
        },
        color: STRINGED_CONSTRUCTION_EBONY,
      },
      {
        id: "headstock",
        shape: { type: "box", width: head, height: neck / 2, depth: nut * 1.6 },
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
      ...Array.from(
        { length: STRINGED_CONSTRUCTION_FRETS },
        (_, k): IAutoMovieModelSite<`fret${number}`> => {
          const distance: number = (fretAt(k) + fretAt(k + 1)) / 2;
          return {
            id: `fret${k + 1}`,
            kind: "bar",
            symmetry: "half",
            at: {
              ...end,
              offset: { x: -distance },
              facing: { out: { x: 0, y: 1, z: 0 }, along: "z" },
            },
            length: boardAt(distance),
          };
        },
      ),
      ...declareStrings(
        6,
        { at: end, span: nut },
        { at: { ...end, offset: { x: -scale } }, span: saddle },
      ),
      {
        id: "neck",
        kind: "bar",
        symmetry: "half",
        at: { part: "neck", align: { y: "max" } },
        grip: "power",
        length: reach,
      },
      {
        id: "body",
        kind: "surface",
        at: {
          part: "body",
          align: { x: "max", y: "max" },
          offset: { x: -board / 2 },
        },
        width: board,
        depth: saddle,
      },
    ],
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
